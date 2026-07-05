---
skill: applying-brand-guidelines
description: Apply brand guidelines to code, ensuring consistency in colors, typography, spacing, and component usage
triggers:
  - brand
  - branding
  - design system
  - brand guidelines
  - style guide
runsWithTools:
  - Read
  - Edit
  - Write
  - Grep
  - Glob
---

# Applying Brand Guidelines

This skill helps ensure code adheres to established brand guidelines, including:

## What This Skill Does

1. **Reviews code for brand consistency**
   - Checks color usage against brand palette
   - Validates typography choices
   - Ensures spacing/sizing follows design system
   - Verifies component usage patterns

2. **Applies brand guidelines**
   - Replaces hardcoded values with design tokens
   - Updates components to use brand-approved patterns
   - Ensures accessibility standards are met
   - Maintains visual consistency across the codebase

3. **Reports violations**
   - Identifies deviations from brand guidelines
   - Suggests corrections with specific token/component references
   - Prioritizes changes by impact

## When to Use

- When creating new UI components
- During code review to check brand compliance
- When refactoring to align with updated brand guidelines
- Before releasing customer-facing features

## Instructions

When this skill is invoked:

1. **Locate brand guidelines**: Look for design system documentation in:
   - `/docs/brand-guidelines.md`
   - `/design-system/`
   - `/src/styles/tokens/`
   - Or ask the user where brand guidelines are documented

2. **Analyze target code**: Read the files specified by the user (or current diff if not specified)

3. **Check for violations**:
   - Hardcoded color values (hex, rgb) instead of CSS variables or design tokens
   - Inline font declarations instead of typography tokens
   - Magic numbers for spacing instead of spacing scale
   - Non-standard component patterns

4. **Apply fixes**:
   - Replace violations with proper tokens/variables
   - Update components to use design system primitives
   - Ensure changes maintain functionality and accessibility

5. **Report results**:
   - List all changes made
   - Highlight any areas requiring manual review
   - Suggest next steps if brand guidelines are incomplete

## Example Usage

```
/applying-brand-guidelines src/components/Button.tsx
```

```
/applying-brand-guidelines --check-only
```

## Arguments

- File paths: Specific files to check/fix
- `--check-only`: Report violations without making changes
- `--strict`: Flag even minor deviations
