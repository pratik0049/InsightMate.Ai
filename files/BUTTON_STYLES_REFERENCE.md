# Analytics Dashboard - Modern Button Styles Reference

## 🎨 Button Style Guide

### CYAN BUTTONS (Primary Actions: Upload, Add, View)
```
Gradient: from-cyan-600 to-cyan-500
Hover:    from-cyan-500 to-cyan-400
Shadow:   shadow-lg shadow-cyan-900/40 → shadow-xl
Animation: scale 1.05 on hover, 0.95 on tap
Rounded:  rounded-lg
Used in:
  • Upload File button
  • View Data button
  • Add Visualization button
```

### EMERALD BUTTONS (Success Actions: Get Insights)
```
Gradient: from-emerald-600 to-emerald-500
Hover:    from-emerald-500 to-emerald-400
Shadow:   shadow-lg shadow-emerald-900/40 → shadow-xl
Animation: scale 1.05 on hover, 0.95 on tap
Rounded:  rounded-lg
Used in:
  • Floating "Get Insights" button
  • SummaryPanel "Get Insights" button
```

### SLATE BUTTONS (Navigation: Sidebar Toggle)
```
Gradient: from-slate-700 to-slate-600
Hover:    from-slate-600 to-slate-500
Border:   border-slate-600/50
Shadow:   shadow-lg
Text:     text-slate-200 → hover: text-slate-100
Used in:
  • Sidebar Open/Close button
```

### RED BUTTONS (Destructive: Delete, Remove)
```
Gradient: from-red-600/50 to-red-700/50
Hover:    from-red-600 to-red-700
Border:   border-red-500/50
Shadow:   shadow-lg → hover: shadow-red-500/30
Color:    #fca5a5 (light red text)
Used in:
  • Remove Dataset button
  • Delete Chart button (in grid)
```

---

## 📱 Component Button Locations

### 1. HEADER SECTION
┌─────────────────────────────────────────────────────────────┐
│  Analytics Dashboard    [View Data ↓]    [Close Sidebar]    │
│                          (CYAN)           (SLATE)            │
└─────────────────────────────────────────────────────────────┘

### 2. FILE UPLOAD SECTION
┌─────────────────────────────────────────────────────────────┐
│  📤 Upload your data          [Choose File ↓]               │
│  CSV, XLSX or XLS • Up to 50 MB    (CYAN)                   │
└─────────────────────────────────────────────────────────────┘

### 3. DATA VIEWER SECTION
┌─────────────────────────────────────────────────────────────┐
│  Data Viewer                                                 │
│  [Select File ▼] [Remove ✕] [View Data]                    │
│                  (RED)       (CYAN)                          │
└─────────────────────────────────────────────────────────────┘

### 4. FILTER SIDEBAR
┌──────────────────────────────┐
│  Configuration Options       │
│  ...                         │
│  [Add Visualization]         │
│      (CYAN)                  │
└──────────────────────────────┘

### 5. VISUALIZATION CARDS
┌────────────────────────────────┐
│  Chart Title        ⋮⋮  [✕]    │
│                         (RED)   │
│  ┌──────────────────────────┐  │
│  │                          │  │
│  │    Chart Content         │  │
│  │                          │  │
│  └──────────────────────────┘  │
└────────────────────────────────┘

### 6. AI INSIGHTS PANEL
┌─────────────────────────────────────────────────────────────┐
│  AI Insights                        [Get Insights]          │
│  Key insights, trends, etc...           (EMERALD)           │
└─────────────────────────────────────────────────────────────┘

### 7. FLOATING ACTION BUTTON (Bottom-Right)
                    ┌──────────────┐
                    │   💡 Get     │
                    │  Insights    │
                    │ (EMERALD)    │
                    └──────────────┘

---

## 🎬 Animation Details

### All Primary Buttons:
```
Hover Effect:
- Scale: 1.05 (5% larger)
- Duration: 200ms
- Shadow brightens and expands
- Gradient shifts (darker → lighter)

Tap Effect:
- Scale: 0.95 (5% smaller)
- Duration: Instant
- Provides tactile feedback

Transition:
- All changes: 200ms ease
- Smooth color and shadow transitions
```

---

## 🎨 Shadow Glow Effects

### Cyan Glow:
```
shadow-lg shadow-cyan-900/40
→ hover: shadow-xl
Creates a 40% opacity blue-tinted shadow that expands on hover
```

### Emerald Glow:
```
shadow-lg shadow-emerald-900/40
→ hover: shadow-xl
Creates a 40% opacity green-tinted shadow that expands on hover
```

### Red Glow:
```
shadow-lg
→ hover: shadow-red-500/30
Subtle red tinted shadow for destructive actions
```

---

## ✨ Visual Hierarchy

1. **Most Important:** Get Insights (Emerald - Bottom Right, Floating)
2. **Primary Actions:** Upload, Add, View (Cyan - Throughout)
3. **Secondary Actions:** Navigation (Slate - Header)
4. **Destructive Actions:** Delete, Remove (Red - Contextual)

---

## 🔄 Consistency Rules

✅ All buttons use:
- Rounded corners (`rounded-lg` = 10px)
- Gradient backgrounds
- Shadow effects with 40% opacity glows
- Smooth 200ms transitions
- Scale animations (1.05x hover, 0.95x tap)
- Medium to semibold font weights

❌ Avoid:
- Flat colors (use gradients)
- No shadows (add glow effects)
- Instant transitions (use 200-300ms)
- No feedback on interaction

---

## 📊 Button Sizes

### Standard Buttons:
- Padding: `px-4 py-2.5`
- Font: `text-sm` to `text-base`
- Height: ~44px

### Compact Buttons:
- Icon-only buttons: `32px × 32px`
- Used for: Remove, Delete

### Large Buttons:
- Full-width in forms
- Floating action buttons
- Primary CTAs

---

## 🎯 Implementation Checklist

- ✅ Cyan gradients for primary actions
- ✅ Emerald gradients for success states
- ✅ Red gradients for destructive actions
- ✅ Slate gradients for navigation
- ✅ Shadow glow effects on all buttons
- ✅ 1.05x scale on hover
- ✅ 0.95x scale on tap
- ✅ 200ms smooth transitions
- ✅ Motion wrapper (framer-motion)
- ✅ Consistent padding (px-4 py-2.5)
- ✅ Rounded corners (rounded-lg)
- ✅ Font weights (font-medium to font-semibold)

All buttons are now **modern, animated, and attractive!** 🚀
