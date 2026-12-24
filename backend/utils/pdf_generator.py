"""Create reports in memory so one user's download cannot return another file."""

from html import escape
from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.graphics.shapes import Drawing, Rect, String
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def generate_pdf(document: dict) -> bytes:
    buffer = BytesIO()
    report = SimpleDocTemplate(
        buffer, pagesize=A4, rightMargin=22 * mm, leftMargin=22 * mm,
        topMargin=20 * mm, bottomMargin=20 * mm,
    )
    styles = getSampleStyleSheet()
    result = document["result"]
    story = [
        Paragraph("DataPilot | Dataset report", styles["Title"]),
        Spacer(1, 5 * mm),
        Paragraph(f"Dataset: {escape(document['filename'])}", styles["Heading2"]),
        Paragraph(f"Analyzed: {document['created_at']:%d %B %Y, %H:%M UTC}", styles["Normal"]),
        Spacer(1, 6 * mm),
        Paragraph("Overview", styles["Heading2"]),
        Paragraph(
            f"{result['rows']:,} rows · {len(result['columns'])} columns · "
            f"{len(result['numeric_columns'])} numeric columns", styles["Normal"],
        ),
        Paragraph(
            f"{result['quality']['missing_cells']:,} missing cells · "
            f"{result['quality']['duplicate_rows']:,} duplicate rows" if result["quality"]["duplicate_rows"] is not None
            else "Duplicate row count unavailable for this legacy analysis", styles["Normal"],
        ),
        Spacer(1, 6 * mm),
        Paragraph("Numeric summary", styles["Heading2"]),
    ]
    if result["statistics"]:
        rows = [["Column", "Count", "Mean", "Median", "Min", "Max"]]
        for name, stats in result["statistics"].items():
            rows.append([
                Paragraph(escape(name), styles["BodyText"]),
                "—" if stats["count"] is None else str(stats["count"]),
                *[("—" if stats[key] is None else str(stats[key])) for key in
                  ("mean", "median", "min", "max")],
            ])
        table = Table(rows, colWidths=[42 * mm, 18 * mm, 25 * mm, 25 * mm, 25 * mm, 25 * mm],
                      repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#16233d")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f2f5fa")]),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
        ]))
        story.append(table)
    else:
        story.append(Paragraph("No numeric columns were found.", styles["Normal"]))
    first_column = result["numeric_columns"][0] if result["numeric_columns"] else None
    bins = result.get("histograms", {}).get(first_column, []) if first_column else []
    if bins:
        story.extend([
            Spacer(1, 8 * mm),
            Paragraph(f"Distribution: {escape(first_column)}", styles["Heading2"]),
        ])
        chart = Drawing(450, 125)
        maximum = max(item["count"] for item in bins) or 1
        width = 410 / len(bins)
        for index, item in enumerate(bins):
            height = 87 * item["count"] / maximum
            chart.add(Rect(24 + index * width, 20, width - 6, height,
                           fillColor=colors.HexColor("#486de8"), strokeColor=None))
        chart.add(String(24, 6, "Lower values", fontSize=8, fillColor=colors.HexColor("#71809b")))
        chart.add(String(370, 6, "Higher values", fontSize=8, fillColor=colors.HexColor("#71809b")))
        story.append(chart)
        story.append(Paragraph("Bars show the number of rows in each value range.", styles["Normal"]))
    story.extend([
        Spacer(1, 8 * mm),
        Paragraph("Method", styles["Heading2"]),
        Paragraph(
            ("This report was imported from an earlier DataPilot version. Some metrics "
             "were not stored, and earlier statistics may have been sampled."
             if result.get("legacy") else
             "Statistics use all rows in the uploaded dataset. Missing numeric values are "
             "excluded from each column's calculations. This is descriptive analysis, "
             "not a prediction or an AI generated conclusion."), styles["Normal"],
        ),
    ])
    report.build(story)
    return buffer.getvalue()
