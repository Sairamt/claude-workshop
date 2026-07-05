"""
BrandFormatter - Apply Amazon brand guidelines to documents

This module provides utilities to format Excel, PowerPoint, and PDF documents
according to Amazon brand guidelines.
"""

from typing import Optional, Dict, Any
import os


class BrandFormatter:
    """Apply Amazon brand formatting to various document types."""

    # Amazon Brand Colors
    COLORS = {
        'amazon_orange': '#FF9900',
        'amazon_black': '#232F3E',
        'amazon_orange_rgb': (255, 153, 0),
        'amazon_black_rgb': (35, 47, 62),
        'white': '#FFFFFF',
        'white_rgb': (255, 255, 255),
    }

    # Amazon Brand Typography
    FONTS = {
        'primary': 'Segoe UI',
        'fallback': ['Arial', 'Helvetica', 'sans-serif'],
        'sizes': {
            'heading1': 24,
            'heading2': 18,
            'heading3': 14,
            'body': 11,
            'small': 9,
        }
    }

    def __init__(self):
        """Initialize the BrandFormatter."""
        self.colors = self.COLORS
        self.fonts = self.FONTS

    def format_excel(self, workbook_path: str, output_path: Optional[str] = None) -> str:
        """
        Apply Amazon brand formatting to an Excel workbook.

        Args:
            workbook_path: Path to the Excel file to format
            output_path: Optional output path (defaults to overwriting input)

        Returns:
            Path to the formatted workbook

        Raises:
            ImportError: If openpyxl is not installed
            FileNotFoundError: If workbook_path doesn't exist
        """
        try:
            from openpyxl import load_workbook
            from openpyxl.styles import Font, PatternFill, Alignment
        except ImportError:
            raise ImportError("openpyxl is required. Install with: pip install openpyxl")

        if not os.path.exists(workbook_path):
            raise FileNotFoundError(f"Workbook not found: {workbook_path}")

        output_path = output_path or workbook_path

        # Load workbook
        wb = load_workbook(workbook_path)

        # Define brand styles
        header_font = Font(
            name=self.fonts['primary'],
            size=self.fonts['sizes']['heading3'],
            bold=True,
            color='FFFFFF'
        )
        header_fill = PatternFill(
            start_color='FF9900',  # Amazon Orange (without #)
            end_color='FF9900',
            fill_type='solid'
        )
        body_font = Font(
            name=self.fonts['primary'],
            size=self.fonts['sizes']['body']
        )
        alignment = Alignment(horizontal='left', vertical='center')

        # Apply formatting to all sheets
        for sheet in wb.worksheets:
            # Format header row
            for cell in sheet[1]:
                cell.font = header_font
                cell.fill = header_fill
                cell.alignment = alignment

            # Format body rows
            for row in sheet.iter_rows(min_row=2):
                for cell in row:
                    cell.font = body_font
                    cell.alignment = alignment

            # Auto-adjust column widths
            for column in sheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    if cell.value:
                        max_length = max(max_length, len(str(cell.value)))
                adjusted_width = min(max_length + 2, 50)
                sheet.column_dimensions[column_letter].width = adjusted_width

        # Save formatted workbook
        wb.save(output_path)
        return output_path

    def format_powerpoint(self, pptx_path: str, output_path: Optional[str] = None) -> str:
        """
        Apply Amazon brand formatting to a PowerPoint presentation.

        Args:
            pptx_path: Path to the PowerPoint file to format
            output_path: Optional output path (defaults to overwriting input)

        Returns:
            Path to the formatted presentation

        Raises:
            ImportError: If python-pptx is not installed
            FileNotFoundError: If pptx_path doesn't exist
        """
        try:
            from pptx import Presentation
            from pptx.util import Pt
            from pptx.dml.color import RGBColor
            from pptx.enum.text import PP_ALIGN
        except ImportError:
            raise ImportError("python-pptx is required. Install with: pip install python-pptx")

        if not os.path.exists(pptx_path):
            raise FileNotFoundError(f"Presentation not found: {pptx_path}")

        output_path = output_path or pptx_path

        # Load presentation
        prs = Presentation(pptx_path)

        # Apply branding to each slide
        for slide in prs.slides:
            # Update background (optional - uncomment to apply)
            # background = slide.background
            # fill = background.fill
            # fill.solid()
            # fill.fore_color.rgb = RGBColor(*self.colors['white_rgb'])

            # Format text in all shapes
            for shape in slide.shapes:
                if not hasattr(shape, "text_frame"):
                    continue

                text_frame = shape.text_frame
                for paragraph in text_frame.paragraphs:
                    # Apply font to all runs
                    for run in paragraph.runs:
                        run.font.name = self.fonts['primary']

                        # Title formatting
                        if shape == slide.shapes.title:
                            run.font.size = Pt(self.fonts['sizes']['heading1'])
                            run.font.bold = True
                            run.font.color.rgb = RGBColor(*self.colors['amazon_black_rgb'])
                        else:
                            run.font.size = Pt(self.fonts['sizes']['body'])
                            run.font.color.rgb = RGBColor(*self.colors['amazon_black_rgb'])

        # Save formatted presentation
        prs.save(output_path)
        return output_path

    def format_pdf_content(self, content: Dict[str, Any]) -> Dict[str, Any]:
        """
        Apply Amazon brand formatting to PDF content structure.

        Note: Direct PDF editing is complex. This method returns a formatted
        content structure that can be used with PDF generation libraries like
        ReportLab or WeasyPrint.

        Args:
            content: Dictionary containing PDF content (text, headings, etc.)

        Returns:
            Formatted content dictionary with brand styles applied
        """
        formatted_content = {
            'styles': {
                'heading1': {
                    'font': self.fonts['primary'],
                    'size': self.fonts['sizes']['heading1'],
                    'color': self.colors['amazon_black'],
                    'bold': True,
                },
                'heading2': {
                    'font': self.fonts['primary'],
                    'size': self.fonts['sizes']['heading2'],
                    'color': self.colors['amazon_black'],
                    'bold': True,
                },
                'body': {
                    'font': self.fonts['primary'],
                    'size': self.fonts['sizes']['body'],
                    'color': self.colors['amazon_black'],
                },
                'highlight': {
                    'background': self.colors['amazon_orange'],
                    'color': self.colors['white'],
                },
            },
            'content': content,
        }
        return formatted_content

    def generate_reportlab_styles(self) -> 'Dict[str, Any]':
        """
        Generate ReportLab StyleSheet with Amazon brand styles.

        Returns:
            Dictionary of ReportLab ParagraphStyle objects

        Raises:
            ImportError: If reportlab is not installed
        """
        try:
            from reportlab.lib.styles import ParagraphStyle
            from reportlab.lib.colors import HexColor
            from reportlab.lib.enums import TA_LEFT, TA_CENTER
        except ImportError:
            raise ImportError("reportlab is required. Install with: pip install reportlab")

        styles = {
            'Heading1': ParagraphStyle(
                'Heading1',
                fontName=self.fonts['primary'],
                fontSize=self.fonts['sizes']['heading1'],
                textColor=HexColor(self.colors['amazon_black']),
                spaceAfter=12,
                bold=True,
            ),
            'Heading2': ParagraphStyle(
                'Heading2',
                fontName=self.fonts['primary'],
                fontSize=self.fonts['sizes']['heading2'],
                textColor=HexColor(self.colors['amazon_black']),
                spaceAfter=10,
                bold=True,
            ),
            'BodyText': ParagraphStyle(
                'BodyText',
                fontName=self.fonts['primary'],
                fontSize=self.fonts['sizes']['body'],
                textColor=HexColor(self.colors['amazon_black']),
                alignment=TA_LEFT,
            ),
            'Highlight': ParagraphStyle(
                'Highlight',
                fontName=self.fonts['primary'],
                fontSize=self.fonts['sizes']['body'],
                textColor=HexColor(self.colors['white']),
                backColor=HexColor(self.colors['amazon_orange']),
            ),
        }
        return styles

    def get_color_rgb(self, color_name: str) -> tuple:
        """
        Get RGB tuple for a brand color.

        Args:
            color_name: Name of the color (e.g., 'amazon_orange')

        Returns:
            RGB tuple (r, g, b)
        """
        rgb_key = f"{color_name}_rgb"
        if rgb_key in self.colors:
            return self.colors[rgb_key]

        # Convert hex to RGB if only hex is available
        hex_color = self.colors.get(color_name, '#000000')
        hex_color = hex_color.lstrip('#')
        return tuple(int(hex_color[i:i+2], 16) for i in (0, 2, 4))

    def get_color_hex(self, color_name: str) -> str:
        """
        Get hex value for a brand color.

        Args:
            color_name: Name of the color (e.g., 'amazon_orange')

        Returns:
            Hex color string
        """
        return self.colors.get(color_name, '#000000')


# Example usage
if __name__ == "__main__":
    formatter = BrandFormatter()

    print("Amazon Brand Formatter")
    print("=" * 50)
    print(f"Primary Font: {formatter.fonts['primary']}")
    print(f"Amazon Orange: {formatter.colors['amazon_orange']}")
    print(f"Amazon Black: {formatter.colors['amazon_black']}")
    print("\nExample usage:")
    print("  formatter.format_excel('input.xlsx', 'output.xlsx')")
    print("  formatter.format_powerpoint('input.pptx', 'output.pptx')")
