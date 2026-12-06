from __future__ import annotations

from datetime import datetime
from io import BytesIO
from pathlib import Path
from typing import Any
from docxtpl import DocxTemplate

TEMPLATE_PATH = (
    Path(__file__).resolve().parent.parent.parent / "templates" / "report_template.docx"
)


def _format_variant(variant: Any) -> dict[str, Any] | None:
    if variant is None:
        return None
    return {
        "wall_height_m": round(variant.wall_height_m, 2),
        "height_savings_m": round(variant.height_savings_m, 2),
        "overflow_pct": round(variant.overflow_pct, 2),
        "overflow_volume_m3": round(variant.overflow_volume_m3, 2),
        "capex_raw": round(variant.capex_raw, 1),
    }


def build_report_docx(calc_response: Any, ai_analysis: str) -> BytesIO:
    """Заполняет Word-шаблон расчётными значениями и текстом ИИ."""
    doc = DocxTemplate(TEMPLATE_PATH)

    inp = calc_response.input
    res = calc_response.result
    variants_map = {v.scenario_type: v for v in res.variants}

    context = {
        "report_date": datetime.now().strftime("%d.%m.%Y"),
        "tank_volume": res.tank_volume,
        "tank_diameter_m": round(res.tank_diameter_m, 2),
        "liquid_level_h0": round(res.liquid_level_h0, 2),
        "liquid_volume_m3": round(res.liquid_volume_m3, 1),
        "clearance_l": round(inp.clearance_l, 2),
        "crest_width_b": round(inp.crest_width_b, 2),
        "initial_velocity_ms": round(res.wave.initial_velocity_ms, 2),
        "froude_number": round(res.wave.froude_number, 2),
        "plain": _format_variant(variants_map.get("plain")),
        "gwk": _format_variant(variants_map.get("gwk")),
        "recommended_title": (
            "Стенка с горизонтальным козырьком (ГВК 90°)"
            if res.recommended_variant == "gwk"
            else "Классическая стенка без козырька"
        ),
        "ai_analysis": ai_analysis,
    }

    doc.render(context)
    buffer = BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer