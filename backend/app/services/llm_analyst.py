from __future__ import annotations

import json
import logging
from typing import Any
from openai import AsyncOpenAI

from app.config import get_settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """Ты — ведущий инженер-проектировщик промышленной и пожарной безопасности резервуарных парков (РВС).
Тебе переданы верифицированные результаты гидродинамического расчёта защитных ограждений по методикам А. С. Швыркова и Буй Куанг Тиена.

Составь краткое, технически грамотное заключение для раздела «Анализ результатов и инженерные рекомендации» технического отчёта (3–4 абзаца, деловой инженерный стиль, обычный текст без Markdown-разметки, звёздочек и решёток).

Строгие правила:
1. Используй ТОЛЬКО переданные числа. Ничего не пересчитывай и не придумывай новые параметры.
2. Сравни классическую вертикальную стенку (plain) и стенку с горизонтальным волноотражающим козырьком (gwk, ГВК 90°): укажи высоту стенки, экономию высоты, долю и объём перелива, материалоёмкость (площадь бетона).
3. Если у какого-либо варианта есть перелив (overflow_pct > 0), укажи параметры требуемого второго рубежа защиты (расстояние и высоту).
4. Если флаг is_basin_capacity_sufficient равен false, отметь, что высота стенки увеличена расчётным ядром для обеспечения статической вместимости чаши.
5. Обоснуй выбор рекомендуемого варианта (recommended_variant)."""


def _build_fallback_text(calc_response: Any) -> str:
    """Резервное заключение на случай отсутствия ключа Groq или сбоя сети."""
    inp = calc_response.input
    res = calc_response.result

    lines = [
        f"Выполнен гидродинамический расчёт защитных ограждений для резервуара РВС-{res.tank_volume} "
        f"(внутренний диаметр {res.tank_diameter_m} м, исходный уровень налива {res.liquid_level_h0} м, "
        f"объём жидкости {res.liquid_volume_m3} м³) при межстенном расстоянии {inp.clearance_l} м."
    ]
    for v in res.variants:
        name = (
            "Стенка с горизонтальным козырьком (ГВК 90°)"
            if v.scenario_type == "gwk"
            else "Классическая стенка без козырька"
        )
        lines.append(
            f"{name}: расчётная высота {v.wall_height_m:.2f} м ({v.relative_height * 100:.0f}% от h₀), "
            f"доля перелива {v.overflow_pct:.1f}% ({v.overflow_volume_m3:.1f} м³), "
            f"материалоёмкость {v.capex_raw:.1f} м² бетона."
        )
        if v.secondary_wall_height_m > 0:
            lines.append(
                f"Для удержания перелива требуется второй рубеж на расстоянии "
                f"{v.secondary_wall_dist_m:.1f} м высотой {v.secondary_wall_height_m:.1f} м."
            )

    rec = (
        "с горизонтальным волноотражающим козырьком (ГВК 90°)"
        if res.recommended_variant == "gwk"
        else "без козырька"
    )
    lines.append(
        f"По совокупности критериев безопасности и материалоёмкости рекомендуется вариант {rec}."
    )
    return "\n\n".join(lines)


async def generate_engineering_analysis(calc_response: Any) -> str:
    """Формирует текстовый анализ результатов моделирования через Groq API."""
    settings = get_settings()
    if not settings.groq_api_key:
        return _build_fallback_text(calc_response)

    inp = calc_response.input
    res = calc_response.result

    payload = {
        "input": {
            "tank_volume_m3": inp.tank_volume,
            "clearance_l_m": inp.clearance_l,
            "crest_width_b_m": inp.crest_width_b,
            "requested_wall_height_m": inp.plain_wall_height,
        },
        "tank_and_wave": {
            "diameter_m": res.tank_diameter_m,
            "liquid_level_h0_m": res.liquid_level_h0,
            "liquid_volume_m3": res.liquid_volume_m3,
            "initial_velocity_ms": res.wave.initial_velocity_ms,
            "froude_number": res.wave.froude_number,
        },
        "variants": [
            {
                "type": v.scenario_type,
                "wall_height_m": v.wall_height_m,
                "relative_height_pct": round(v.relative_height * 100, 1),
                "height_savings_m": v.height_savings_m,
                "overflow_pct": v.overflow_pct,
                "overflow_volume_m3": v.overflow_volume_m3,
                "secondary_wall_dist_m": v.secondary_wall_dist_m,
                "secondary_wall_height_m": v.secondary_wall_height_m,
                "capex_concrete_m2": v.capex_raw,
                "is_basin_capacity_sufficient": v.engineering_details.is_basin_capacity_sufficient,
                "formula_reference": v.engineering_details.formula_reference,
            }
            for v in res.variants
        ],
        "recommended_variant": res.recommended_variant,
    }

    client = AsyncOpenAI(
        api_key=settings.groq_api_key,
        base_url="https://api.groq.com/openai/v1",
        timeout=20.0,
    )

    try:
        completion = await client.chat.completions.create(
            model=settings.groq_model,
            temperature=0.2,
            max_tokens=2500,
            reasoning_effort="low",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": (
                        "Сформируй инженерное описание по следующим расчётным данным:\n"
                        f"{json.dumps(payload, ensure_ascii=False)}"
                    ),
                },
            ],
        )
        content = completion.choices[0].message.content
        return content.strip() if content else _build_fallback_text(calc_response)
    except Exception as exc:
        logger.warning("Ошибка обращения к Groq API, использован резервный шаблон: %s", exc)
        return _build_fallback_text(calc_response)