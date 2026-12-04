## Responsive behavior

- **Hints are configurable on small screens**: showing or hiding hints at a given width is an option or a CSS variable, never a hard-coded breakpoint. Many touch devices have no keyboard, so the default may hide them.
- **Fluid components**: the bar and the inline hints adapt to the container, not to fixed pixel widths.
- **Relative units**: prefer `rem` and `em` so the hints scale with the user's font settings.
- **Container-friendly**: do not assume the viewport width; the host app may render the library inside a narrow panel.
- **Touch targets**: any interactive element is at least 44x44px.
- **Readable typography**: key hints stay legible at small sizes without zoom.
- **Test across sizes**: check the three modes on mobile, tablet and desktop widths.
