#!/usr/bin/env python3
"""Validate the presentation against Amazon brand guidelines."""

import sys
sys.path.insert(0, '/workshop/brand-test/.claude/skills/applying-brand-guidelines')

from validate_brand import BrandValidator

def main():
    # Read the HTML presentation
    with open('/workshop/2048_Game_Project_Overview.html', 'r') as f:
        content = f.read()

    # Validate against brand guidelines
    validator = BrandValidator(strict_mode=False)
    violations = validator.validate_all(content, content_type='html')

    # Generate report
    print(validator.generate_report())

    return len(violations)

if __name__ == "__main__":
    sys.exit(main())
