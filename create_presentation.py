"""
Create 2048 Game Project Overview PowerPoint with Amazon branding
"""

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor

# Amazon Brand Colors
AMAZON_ORANGE_RGB = (255, 153, 0)
AMAZON_BLACK_RGB = (35, 47, 62)
WHITE_RGB = (255, 255, 255)

def create_presentation():
    """Create the 2048 Game Project Overview presentation."""
    prs = Presentation()
    prs.slide_width = Inches(10)
    prs.slide_height = Inches(7.5)

    # Slide 1: Title Slide
    slide1 = prs.slides.add_slide(prs.slide_layouts[6])  # Blank layout

    # Add background color
    background = slide1.background
    fill = background.fill
    fill.solid()
    fill.fore_color.rgb = RGBColor(*WHITE_RGB)

    # Add title
    title_box = slide1.shapes.add_textbox(Inches(1), Inches(2.5), Inches(8), Inches(1.5))
    title_frame = title_box.text_frame
    title_frame.text = "2048 Game Project Overview"
    title_para = title_frame.paragraphs[0]
    title_para.alignment = PP_ALIGN.CENTER
    title_para.font.size = Pt(44)
    title_para.font.bold = True
    title_para.font.name = "Segoe UI"
    title_para.font.color.rgb = RGBColor(*AMAZON_BLACK_RGB)

    # Add accent bar
    accent_shape = slide1.shapes.add_shape(
        1,  # Rectangle
        Inches(3), Inches(4.2), Inches(4), Inches(0.3)
    )
    accent_fill = accent_shape.fill
    accent_fill.solid()
    accent_fill.fore_color.rgb = RGBColor(*AMAZON_ORANGE_RGB)
    accent_shape.line.color.rgb = RGBColor(*AMAZON_ORANGE_RGB)

    # Add subtitle
    subtitle_box = slide1.shapes.add_textbox(Inches(1), Inches(5), Inches(8), Inches(0.8))
    subtitle_frame = subtitle_box.text_frame
    subtitle_frame.text = "Built with EPCC Workflow"
    subtitle_para = subtitle_frame.paragraphs[0]
    subtitle_para.alignment = PP_ALIGN.CENTER
    subtitle_para.font.size = Pt(24)
    subtitle_para.font.name = "Segoe UI"
    subtitle_para.font.color.rgb = RGBColor(*AMAZON_BLACK_RGB)

    # Slide 2: Features
    slide2 = prs.slides.add_slide(prs.slide_layouts[6])  # Blank layout

    # Background
    background2 = slide2.background
    fill2 = background2.fill
    fill2.solid()
    fill2.fore_color.rgb = RGBColor(*WHITE_RGB)

    # Title
    title2_box = slide2.shapes.add_textbox(Inches(0.5), Inches(0.5), Inches(9), Inches(0.8))
    title2_frame = title2_box.text_frame
    title2_frame.text = "Key Features"
    title2_para = title2_frame.paragraphs[0]
    title2_para.font.size = Pt(36)
    title2_para.font.bold = True
    title2_para.font.name = "Segoe UI"
    title2_para.font.color.rgb = RGBColor(*AMAZON_BLACK_RGB)

    # Add orange header bar
    header_shape = slide2.shapes.add_shape(
        1,  # Rectangle
        Inches(0.5), Inches(1.4), Inches(9), Inches(0.1)
    )
    header_fill = header_shape.fill
    header_fill.solid()
    header_fill.fore_color.rgb = RGBColor(*AMAZON_ORANGE_RGB)
    header_shape.line.color.rgb = RGBColor(*AMAZON_ORANGE_RGB)

    # Features list
    features = [
        "Score History - Track player performance over time",
        "Leaderboard - Competitive rankings and achievements",
        "Game State Persistence - Save and resume gameplay",
        "Modern Tech Stack - Built with React + TypeScript"
    ]

    y_position = 2.2
    for i, feature in enumerate(features, 1):
        # Bullet point (orange circle)
        bullet_shape = slide2.shapes.add_shape(
            9,  # Oval
            Inches(1), Inches(y_position + 0.1), Inches(0.15), Inches(0.15)
        )
        bullet_fill = bullet_shape.fill
        bullet_fill.solid()
        bullet_fill.fore_color.rgb = RGBColor(*AMAZON_ORANGE_RGB)
        bullet_shape.line.fill.background()

        # Feature text
        feature_box = slide2.shapes.add_textbox(
            Inches(1.3), Inches(y_position), Inches(7.7), Inches(0.6)
        )
        feature_frame = feature_box.text_frame
        feature_frame.text = feature
        feature_frame.word_wrap = True
        feature_para = feature_frame.paragraphs[0]
        feature_para.font.size = Pt(18)
        feature_para.font.name = "Segoe UI"
        feature_para.font.color.rgb = RGBColor(*AMAZON_BLACK_RGB)

        y_position += 1.0

    # Slide 3: EPCC Workflow Summary
    slide3 = prs.slides.add_slide(prs.slide_layouts[6])  # Blank layout

    # Background
    background3 = slide3.background
    fill3 = background3.fill
    fill3.solid()
    fill3.fore_color.rgb = RGBColor(*WHITE_RGB)

    # Title
    title3_box = slide3.shapes.add_textbox(Inches(0.5), Inches(0.5), Inches(9), Inches(0.8))
    title3_frame = title3_box.text_frame
    title3_frame.text = "EPCC Workflow Overview"
    title3_para = title3_frame.paragraphs[0]
    title3_para.font.size = Pt(36)
    title3_para.font.bold = True
    title3_para.font.name = "Segoe UI"
    title3_para.font.color.rgb = RGBColor(*AMAZON_BLACK_RGB)

    # Add orange header bar
    header3_shape = slide3.shapes.add_shape(
        1,  # Rectangle
        Inches(0.5), Inches(1.4), Inches(9), Inches(0.1)
    )
    header3_fill = header3_shape.fill
    header3_fill.solid()
    header3_fill.fore_color.rgb = RGBColor(*AMAZON_ORANGE_RGB)
    header3_shape.line.color.rgb = RGBColor(*AMAZON_ORANGE_RGB)

    # EPCC phases
    phases = [
        ("Explore", "Thorough codebase understanding and requirements gathering"),
        ("Plan", "Strategic design with architectural considerations"),
        ("Code", "Implementation with confidence and best practices"),
        ("Commit", "Final validation and quality assurance")
    ]

    y_pos = 2.0
    for phase_name, phase_desc in phases:
        # Phase name box with orange background
        phase_box = slide3.shapes.add_shape(
            1,  # Rectangle
            Inches(1), Inches(y_pos), Inches(2), Inches(0.5)
        )
        phase_box_fill = phase_box.fill
        phase_box_fill.solid()
        phase_box_fill.fore_color.rgb = RGBColor(*AMAZON_ORANGE_RGB)
        phase_box.line.color.rgb = RGBColor(*AMAZON_ORANGE_RGB)

        # Phase name text
        phase_text_frame = phase_box.text_frame
        phase_text_frame.text = phase_name
        phase_text_para = phase_text_frame.paragraphs[0]
        phase_text_para.alignment = PP_ALIGN.CENTER
        phase_text_para.font.size = Pt(18)
        phase_text_para.font.bold = True
        phase_text_para.font.name = "Segoe UI"
        phase_text_para.font.color.rgb = RGBColor(*WHITE_RGB)
        phase_text_frame.vertical_anchor = 1  # Middle

        # Phase description
        desc_box = slide3.shapes.add_textbox(
            Inches(3.2), Inches(y_pos), Inches(5.8), Inches(0.5)
        )
        desc_frame = desc_box.text_frame
        desc_frame.text = phase_desc
        desc_frame.word_wrap = True
        desc_para = desc_frame.paragraphs[0]
        desc_para.font.size = Pt(14)
        desc_para.font.name = "Segoe UI"
        desc_para.font.color.rgb = RGBColor(*AMAZON_BLACK_RGB)
        desc_frame.vertical_anchor = 1  # Middle

        y_pos += 1.0

    # Footer with customer-centric message
    footer_box = slide3.shapes.add_textbox(Inches(0.5), Inches(6.8), Inches(9), Inches(0.5))
    footer_frame = footer_box.text_frame
    footer_frame.text = "Built with customer obsession and innovation"
    footer_para = footer_frame.paragraphs[0]
    footer_para.alignment = PP_ALIGN.CENTER
    footer_para.font.size = Pt(12)
    footer_para.font.italic = True
    footer_para.font.name = "Segoe UI"
    footer_para.font.color.rgb = RGBColor(*AMAZON_ORANGE_RGB)

    # Save presentation
    output_file = "/workshop/2048_Game_Project_Overview.pptx"
    prs.save(output_file)
    print(f"✓ Presentation created: {output_file}")
    print(f"✓ Applied Amazon brand guidelines:")
    print(f"  - Colors: Amazon Orange (#FF9900) and Amazon Black (#232F3E)")
    print(f"  - Font: Segoe UI")
    print(f"  - 3 slides with branded design elements")
    return output_file

if __name__ == "__main__":
    create_presentation()
