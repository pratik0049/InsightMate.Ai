# 🎨 Analytics Dashboard - Modern Button Styles Visual Guide

## Color Palette

### 🔵 Cyan (Primary Actions)
```
Base:        #06B6D4 (cyan-600)
Light:       #22D3EE (cyan-500)
Lighter:     #06B6D4 (cyan-400)
Shadow Base: #164E63 (cyan-900)
Used For:    Upload, View Data, Add Visualization
Example:     from-cyan-600 to-cyan-500
             hover: from-cyan-500 to-cyan-400
```

### 🟢 Emerald (Success Actions)
```
Base:        #059669 (emerald-600)
Light:       #10B981 (emerald-500)
Lighter:     #6EE7B7 (emerald-400)
Shadow Base: #064E3B (emerald-900)
Used For:    Get Insights, Proceed to Analysis
Example:     from-emerald-600 to-emerald-500
             hover: from-emerald-500 to-emerald-400
```

### ⚫ Slate (Navigation)
```
Base:        #475569 (slate-700)
Light:       #64748B (slate-600)
Lighter:     #94A3B8 (slate-500)
Shadow Base: #1E293B (slate-900)
Used For:    Sidebar Toggle, Secondary Actions
Example:     from-slate-700 to-slate-600
             hover: from-slate-600 to-slate-500
```

### 🔴 Red (Destructive)
```
Base:        #DC2626 (red-600)
Light:       #EF4444 (red-500)
Lighter:     #FCA5A5 (red-300)
Shadow Base: #7F1D1D (red-900)
Used For:    Delete, Remove, Danger Actions
Example:     from-red-600/50 to-red-700/50
             hover: from-red-600 to-red-700
```

---

## Button States

### 🔵 CYAN BUTTON STATES

#### Rest State:
```
bg-gradient-to-r from-cyan-600 to-cyan-500
shadow-lg shadow-cyan-900/40
```
Visual: Cyan gradient button with blue-tinted shadow

#### Hover State:
```
bg-gradient-to-r from-cyan-500 to-cyan-400
shadow-lg shadow-cyan-900/40 hover:shadow-xl
transform hover:scale-105
```
Visual: Lighter cyan gradient, bigger shadow, scaled up 5%

#### Active/Tap State:
```
transform scale-95
```
Visual: Button shrinks 5% for tactile feedback

#### Disabled State:
```
opacity-60 disabled:cursor-not-allowed
```
Visual: Faded appearance, not clickable

---

### 🟢 EMERALD BUTTON STATES

#### Rest State:
```
bg-gradient-to-r from-emerald-600 to-emerald-500
shadow-lg shadow-emerald-900/40
```
Visual: Emerald gradient button with green-tinted shadow

#### Hover State:
```
bg-gradient-to-r from-emerald-500 to-emerald-400
shadow-lg shadow-emerald-900/40 hover:shadow-xl
transform hover:scale-105
```
Visual: Lighter emerald gradient, bigger shadow, scaled up 5%

#### Active/Tap State:
```
transform scale-95
```
Visual: Button shrinks 5% for tactile feedback

---

### ⚫ SLATE BUTTON STATES

#### Rest State:
```
bg-gradient-to-r from-slate-700 to-slate-600
border border-slate-600/50
shadow-lg
text-slate-200
```
Visual: Slate gradient button with border

#### Hover State:
```
bg-gradient-to-r from-slate-600 to-slate-500
text-slate-100
```
Visual: Lighter slate gradient, brighter text

#### Active/Tap State:
```
transform scale-95
```
Visual: Button shrinks 5%

---

### 🔴 RED BUTTON STATES

#### Rest State:
```
bg-gradient-to-r from-red-600/50 to-red-700/50
border border-red-500/50
shadow-lg
color: #fca5a5
```
Visual: Subtle red gradient button with light red text

#### Hover State:
```
bg-gradient-to-r from-red-600 to-red-700
shadow-lg shadow-red-500/30
```
Visual: More opaque red gradient, red-tinted shadow

#### Active/Tap State:
```
transform scale-95
```
Visual: Button shrinks 5%

---

## Complete Button Examples

### Example 1: Upload Button
```jsx
<motion.button
  onClick={handleClick}
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
  className="px-5 py-2.5 rounded-lg 
             bg-gradient-to-r from-cyan-600 to-cyan-500 
             hover:from-cyan-500 hover:to-cyan-400
             text-white font-medium 
             shadow-lg shadow-cyan-900/40 
             hover:shadow-xl
             transition-all duration-200
             flex items-center gap-2"
>
  <svg className="w-4 h-4" />
  Choose File
</motion.button>
```

Visual Display:
```
┌──────────────────────────┐
│ ➕ Choose File          │  ← Cyan gradient
│                          │  ← Blue-tinted shadow
└──────────────────────────┘
         ↓ hover
┌──────────────────────────┐
│ ➕ Choose File          │  ← Lighter cyan
│         ✨ (glow)        │  ← Expanded shadow
│       (scale +5%)        │  ← Grows 5%
└──────────────────────────┘
```

### Example 2: Get Insights Button
```jsx
<motion.button
  onClick={handleClick}
  disabled={isLoading}
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
  className="px-6 py-3 rounded-lg 
             bg-gradient-to-r from-emerald-600 to-emerald-500 
             hover:from-emerald-500 hover:to-emerald-400
             shadow-lg shadow-emerald-900/40 
             hover:shadow-xl
             disabled:opacity-60 disabled:cursor-not-allowed
             text-white font-semibold
             transition-all duration-200
             flex items-center gap-2"
>
  <svg className="w-5 h-5" />
  Get Insights
</motion.button>
```

Visual Display:
```
┌──────────────────────────┐
│ 💡 Get Insights         │  ← Emerald gradient
│                          │  ← Green-tinted shadow
└──────────────────────────┘
         ↓ hover
┌──────────────────────────┐
│ 💡 Get Insights         │  ← Lighter emerald
│         ✨ (glow)        │  ← Expanded shadow
│       (scale +5%)        │  ← Grows 5%
└──────────────────────────┘
         ↓ tap/click
┌──────────────────────────┐
│ 💡 Get Insights         │  ← Shrinks 5%
│                          │
└──────────────────────────┘
```

### Example 3: Remove Button
```jsx
<motion.button
  onClick={handleRemove}
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
  className="p-2.5 rounded-lg 
             bg-gradient-to-r from-red-600/50 to-red-700/50 
             hover:from-red-600 hover:to-red-700
             text-white border border-red-500/50
             shadow-lg hover:shadow-red-500/30
             transition-all duration-200"
  title="Remove dataset"
>
  ✕
</motion.button>
```

Visual Display:
```
┌─────────────┐
│    ✕       │  ← Red gradient (subtle)
│             │  ← Light red text
└─────────────┘
     ↓ hover
┌─────────────┐
│    ✕       │  ← Red gradient (opaque)
│   ✨ glow   │  ← Red shadow glow
│ (scale +5%) │  ← Grows 5%
└─────────────┘
```

---

## Animation Timing

### Motion Configuration:
```javascript
// Hover Animation
whileHover={{ scale: 1.05 }}
Duration: 200ms (default)
Easing: Smooth ease
Effect: Button grows 5% smoothly

// Tap Animation  
whileTap={{ scale: 0.95 }}
Duration: Instant response
Effect: Button shrinks 5% immediately on press
```

### Tailwind Transitions:
```
transition-all duration-200
- Affects: All properties (color, shadow, transform)
- Duration: 200ms
- Easing: Default ease function
```

---

## Size Variations

### Small Button
```
px-3 py-1.5
font-medium
text-sm
Icon: 14px
```

### Medium Button (Standard)
```
px-4 py-2.5
font-medium
text-base
Icon: 16px
```

### Large Button
```
px-6 py-3
font-semibold
text-base
Icon: 18px
```

### Icon-Only Button
```
p-2.5
w-10 h-10
Icon: 16px
```

---

## Shadow Effects

### Cyan Shadow:
```
shadow-lg shadow-cyan-900/40
= box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1),
              0 0 25px rgb(25, 118, 210 / 0.4)

On Hover → shadow-xl
= box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1),
              0 0 35px rgb(25, 118, 210 / 0.5)
```

### Emerald Shadow:
```
shadow-lg shadow-emerald-900/40
= Blue-tinted shadow with 40% opacity

On Hover → shadow-xl
= Expanded shadow with increased opacity
```

### Red Shadow:
```
shadow-lg
= Standard shadow

Hover shadow-red-500/30
= Red-tinted shadow with 30% opacity (subtle)
```

---

## Implementation Checklist

When creating new buttons, ensure:

- [ ] Correct gradient (cyan, emerald, slate, or red)
- [ ] Correct shadow (from-X-900/40 or X-500/30)
- [ ] Motion wrapper (whileHover, whileTap)
- [ ] Scale values (1.05 hover, 0.95 tap)
- [ ] Rounded corners (rounded-lg = 10px)
- [ ] Proper padding (px-4 py-2.5)
- [ ] Font weight (font-medium or font-semibold)
- [ ] Disabled state handling
- [ ] Accessibility (aria-label, title)
- [ ] Transition timing (duration-200)

---

## 🎯 Quick Reference

| Action Type | Color | Gradient | Shadow |
|-------------|-------|----------|--------|
| Primary (Upload, View, Add) | Cyan | from-cyan-600 to-cyan-500 | shadow-cyan-900/40 |
| Success (Insights) | Emerald | from-emerald-600 to-emerald-500 | shadow-emerald-900/40 |
| Navigation | Slate | from-slate-700 to-slate-600 | shadow-lg |
| Destructive (Delete) | Red | from-red-600/50 to-red-700/50 | shadow-red-500/30 |

---

## 🎨 Accessibility Considerations

### Color Contrast:
- ✅ Light text on dark gradients (WCAG AA)
- ✅ Icon + text combinations for clarity
- ✅ Border added for red buttons (subtle)

### Focus States:
```
focus:outline-none
focus:ring-2
focus:ring-{color}-500
focus:ring-offset-2
focus:ring-offset-gray-900
```

### Motion Preferences:
For users with `prefers-reduced-motion`:
```
@media (prefers-reduced-motion: reduce) {
  button {
    transition: none;
    animation: none;
  }
}
```

---

**Now you have a complete, modern button system! 🎉**
