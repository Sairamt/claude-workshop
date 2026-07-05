"""
BrandValidator - Validate content against Amazon brand guidelines

This module provides utilities to check documents for brand compliance
including colors, fonts, brand name capitalization, and tone.
"""

import re
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from enum import Enum


class ViolationSeverity(Enum):
    """Severity levels for brand guideline violations."""
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


@dataclass
class BrandViolation:
    """Represents a brand guideline violation."""
    severity: ViolationSeverity
    category: str
    message: str
    location: Optional[str] = None
    suggestion: Optional[str] = None

    def __str__(self) -> str:
        result = f"[{self.severity.value.upper()}] {self.category}: {self.message}"
        if self.location:
            result += f" (Location: {self.location})"
        if self.suggestion:
            result += f"\n  → Suggestion: {self.suggestion}"
        return result


class BrandValidator:
    """Validate content against Amazon brand guidelines."""

    # Amazon Brand Colors (approved palette)
    APPROVED_COLORS = {
        '#FF9900', '#ff9900',  # Amazon Orange
        '#232F3E', '#232f3e',  # Amazon Black
        '#FFFFFF', '#ffffff',  # White
        '#000000', '#000000',  # Black
    }

    # Approved fonts
    APPROVED_FONTS = {
        'Segoe UI',
        'Arial',
        'Helvetica',
        'sans-serif',
    }

    # Brand name patterns
    BRAND_NAME_PATTERNS = {
        'correct': ['Amazon', 'AWS', 'Amazon Web Services'],
        'incorrect': ['amazon', 'AMAZON', 'Aws', 'aws', 'Amazon web services'],
    }

    # Amazon tone keywords (customer-centric, action-oriented)
    APPROVED_TONE_KEYWORDS = {
        'customer', 'customers', 'simplify', 'innovate', 'deliver',
        'obsess', 'ownership', 'dive deep', 'bias for action', 'learn',
        'scale', 'invent', 'reliable', 'trust', 'secure',
    }

    # Words to avoid (passive, jargon-heavy)
    DISCOURAGED_WORDS = {
        'synergy', 'leverage', 'paradigm', 'utilize', 'facilitate',
        'optimize', 'streamline', 'disrupt', 'ecosystem', 'holistic',
    }

    def __init__(self, strict_mode: bool = False):
        """
        Initialize the BrandValidator.

        Args:
            strict_mode: If True, apply stricter validation rules
        """
        self.strict_mode = strict_mode
        self.violations: List[BrandViolation] = []

    def validate_colors(self, content: str) -> List[BrandViolation]:
        """
        Validate color usage in content.

        Args:
            content: Text content to validate (CSS, HTML, etc.)

        Returns:
            List of color-related violations
        """
        violations = []

        # Find hex colors
        hex_pattern = r'#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b'
        hex_matches = re.finditer(hex_pattern, content)

        for match in hex_matches:
            color = match.group()
            # Normalize 3-digit hex to 6-digit
            if len(color) == 4:
                color = f"#{color[1]*2}{color[2]*2}{color[3]*2}"

            if color.upper() not in [c.upper() for c in self.APPROVED_COLORS]:
                violations.append(BrandViolation(
                    severity=ViolationSeverity.HIGH,
                    category="Color",
                    message=f"Unapproved color found: {color}",
                    location=f"Position {match.start()}",
                    suggestion="Use Amazon Orange (#FF9900) or Amazon Black (#232F3E)"
                ))

        # Find RGB colors
        rgb_pattern = r'rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)'
        rgb_matches = re.finditer(rgb_pattern, content, re.IGNORECASE)

        for match in rgb_matches:
            r, g, b = match.groups()
            # Convert to hex for comparison
            hex_color = f"#{int(r):02x}{int(g):02x}{int(b):02x}".upper()

            if hex_color not in [c.upper() for c in self.APPROVED_COLORS]:
                violations.append(BrandViolation(
                    severity=ViolationSeverity.HIGH,
                    category="Color",
                    message=f"Unapproved RGB color: rgb({r}, {g}, {b})",
                    location=f"Position {match.start()}",
                    suggestion=f"Use rgb(255, 153, 0) for orange or rgb(35, 47, 62) for black"
                ))

        return violations

    def validate_fonts(self, content: str) -> List[BrandViolation]:
        """
        Validate font usage in content.

        Args:
            content: Text content to validate (CSS, HTML, etc.)

        Returns:
            List of font-related violations
        """
        violations = []

        # Find font-family declarations
        font_pattern = r'font-family\s*:\s*["\']?([^;"\']+)["\']?'
        font_matches = re.finditer(font_pattern, content, re.IGNORECASE)

        for match in font_matches:
            font_value = match.group(1).strip()
            fonts = [f.strip().strip('"\'') for f in font_value.split(',')]

            # Check if primary font is approved
            primary_font = fonts[0] if fonts else ""

            if primary_font and primary_font not in self.APPROVED_FONTS:
                violations.append(BrandViolation(
                    severity=ViolationSeverity.MEDIUM,
                    category="Typography",
                    message=f"Unapproved font: {primary_font}",
                    location=f"Position {match.start()}",
                    suggestion="Use 'Segoe UI' as the primary font"
                ))

        return violations

    def validate_brand_names(self, content: str) -> List[BrandViolation]:
        """
        Validate brand name capitalization and usage.

        Args:
            content: Text content to validate

        Returns:
            List of brand name violations
        """
        violations = []

        # Check for incorrect brand name usage
        for incorrect in self.BRAND_NAME_PATTERNS['incorrect']:
            # Use word boundaries to avoid partial matches
            pattern = r'\b' + re.escape(incorrect) + r'\b'
            matches = re.finditer(pattern, content)

            for match in matches:
                # Determine correct form
                if incorrect.lower() == 'amazon':
                    correct = 'Amazon'
                elif incorrect.lower() == 'aws':
                    correct = 'AWS'
                else:
                    correct = 'Amazon Web Services'

                violations.append(BrandViolation(
                    severity=ViolationSeverity.CRITICAL,
                    category="Brand Name",
                    message=f"Incorrect brand name capitalization: '{match.group()}'",
                    location=f"Position {match.start()}",
                    suggestion=f"Use '{correct}'"
                ))

        return violations

    def validate_tone(self, content: str) -> List[BrandViolation]:
        """
        Validate content tone and language.

        Args:
            content: Text content to validate

        Returns:
            List of tone-related violations
        """
        violations = []

        # Check for discouraged words
        words = re.findall(r'\b\w+\b', content.lower())

        for word in set(words):
            if word in self.DISCOURAGED_WORDS:
                pattern = r'\b' + re.escape(word) + r'\b'
                matches = list(re.finditer(pattern, content, re.IGNORECASE))

                violations.append(BrandViolation(
                    severity=ViolationSeverity.LOW,
                    category="Tone",
                    message=f"Discouraged word: '{word}' (found {len(matches)} times)",
                    suggestion="Use clear, customer-focused language"
                ))

        # Check for passive voice (basic detection)
        passive_patterns = [
            r'\bis\s+\w+ed\b',
            r'\bare\s+\w+ed\b',
            r'\bwas\s+\w+ed\b',
            r'\bwere\s+\w+ed\b',
            r'\bbeen\s+\w+ed\b',
        ]

        for pattern in passive_patterns:
            matches = list(re.finditer(pattern, content, re.IGNORECASE))
            if matches and self.strict_mode:
                violations.append(BrandViolation(
                    severity=ViolationSeverity.LOW,
                    category="Tone",
                    message=f"Possible passive voice detected ({len(matches)} instances)",
                    suggestion="Use active voice for clarity and directness"
                ))

        return violations

    def validate_accessibility(self, content: str) -> List[BrandViolation]:
        """
        Validate accessibility considerations.

        Args:
            content: Text content to validate (HTML, etc.)

        Returns:
            List of accessibility violations
        """
        violations = []

        # Check for images without alt text
        img_pattern = r'<img\s+(?![^>]*\balt\s*=)[^>]*>'
        img_matches = re.finditer(img_pattern, content, re.IGNORECASE)

        for match in img_matches:
            violations.append(BrandViolation(
                severity=ViolationSeverity.HIGH,
                category="Accessibility",
                message="Image without alt text",
                location=f"Position {match.start()}",
                suggestion="Add descriptive alt text for screen readers"
            ))

        # Check for sufficient color contrast (simplified check)
        # This is a basic check - proper contrast requires color analysis
        if '#FFFFFF' in content.upper() or '#FFF' in content.upper():
            if '#FF9900' in content.upper():
                violations.append(BrandViolation(
                    severity=ViolationSeverity.MEDIUM,
                    category="Accessibility",
                    message="Potential contrast issue: White text on orange may not meet WCAG AA",
                    suggestion="Use Amazon Black (#232F3E) for text on light backgrounds"
                ))

        return violations

    def validate_all(self, content: str, content_type: str = 'text') -> List[BrandViolation]:
        """
        Run all validation checks on content.

        Args:
            content: Content to validate
            content_type: Type of content ('text', 'html', 'css', 'code')

        Returns:
            List of all violations found
        """
        all_violations = []

        # Run applicable validations based on content type
        if content_type in ['html', 'css', 'code']:
            all_violations.extend(self.validate_colors(content))
            all_violations.extend(self.validate_fonts(content))

        if content_type in ['html', 'code']:
            all_violations.extend(self.validate_accessibility(content))

        # Always check brand names and tone for text content
        all_violations.extend(self.validate_brand_names(content))
        all_violations.extend(self.validate_tone(content))

        # Store violations
        self.violations = all_violations

        return all_violations

    def generate_report(self) -> str:
        """
        Generate a formatted validation report.

        Returns:
            Formatted string report of all violations
        """
        if not self.violations:
            return "✓ No brand guideline violations found!"

        report = ["Brand Validation Report", "=" * 50, ""]

        # Group by severity
        by_severity = {
            ViolationSeverity.CRITICAL: [],
            ViolationSeverity.HIGH: [],
            ViolationSeverity.MEDIUM: [],
            ViolationSeverity.LOW: [],
        }

        for violation in self.violations:
            by_severity[violation.severity].append(violation)

        # Report by severity
        for severity in ViolationSeverity:
            violations = by_severity[severity]
            if violations:
                report.append(f"\n{severity.value.upper()} ({len(violations)} issues):")
                report.append("-" * 50)
                for v in violations:
                    report.append(str(v))
                    report.append("")

        # Summary
        report.append("\nSummary:")
        report.append(f"Total violations: {len(self.violations)}")
        report.append(f"Critical: {len(by_severity[ViolationSeverity.CRITICAL])}")
        report.append(f"High: {len(by_severity[ViolationSeverity.HIGH])}")
        report.append(f"Medium: {len(by_severity[ViolationSeverity.MEDIUM])}")
        report.append(f"Low: {len(by_severity[ViolationSeverity.LOW])}")

        return "\n".join(report)


# Example usage
if __name__ == "__main__":
    validator = BrandValidator(strict_mode=True)

    # Sample content to validate
    sample_css = """
    .header {
        font-family: 'Comic Sans MS', cursive;
        color: #FF0000;
        background: rgb(100, 200, 50);
    }
    .button {
        font-family: 'Segoe UI', sans-serif;
        color: #FF9900;
    }
    """

    sample_text = """
    Welcome to amazon! We leverage synergies to optimize our ecosystem.
    AWS provides holistic solutions for our customers.
    """

    print("Validating CSS...")
    css_violations = validator.validate_all(sample_css, content_type='css')

    print("\nValidating Text...")
    text_violations = validator.validate_all(sample_text, content_type='text')

    print("\n" + validator.generate_report())
