# 📊 Model Building Studio - User Guide

## Quick Start (3 Steps)

### Step 1: Upload Dataset
```
Home Dashboard → Q&A Chat Interface
    ↓
Click "Upload File" button
    ↓
Select CSV or Excel file
    ↓
Wait for upload confirmation
```

### Step 2: Open Model Builder
```
Home Dashboard
    ↓
Scroll to "Model Building Studio"
    ↓
Click "Open Model Building"
```

### Step 3: Train Your Model
```
Step 1: Select Algorithm
  └─ Click dropdown → Choose from 5 options

Step 2: Choose Features
  └─ Check boxes for columns to include
  └─ Features ranked by importance

Step 3: Configure Hyperparameters (Optional)
  └─ Adjust model settings
  └─ Default values provided

Step 4: Train
  └─ Click "Train Model" button
  └─ Watch real-time progress
```

## Detailed Workflow

```
┌─────────────────────────────────────────────────────────────┐
│                 MODEL BUILDING STUDIO                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  DESKTOP VIEW (3-Panel Layout)                             │
│  ┌────────────────┐ ┌────────────┐ ┌──────────────────┐  │
│  │  CONFIG PANEL  │ │  TRAINING  │ │  EXPLANATIONS    │  │
│  │                │ │   PANEL    │ │     PANEL        │  │
│  │ [Algorithm ▼] │ │            │ │                  │  │
│  │                │ │ Progress:  │ │ • Feature Info   │  │
│  │ [Features ✓]   │ │ ████░░░░░░ │ │ • SHAP Values    │  │
│  │                │ │ 45% (E: 5) │ │ • Metrics        │  │
│  │ [Parameters]   │ │            │ │ • Model Behavior │  │
│  │                │ │ Metrics:   │ │                  │  │
│  │ [Train Btn]    │ │ Acc: 0.86  │ │ Model Limitations│  │
│  │                │ │ F1:  0.85  │ │ Recommendations  │  │
│  │ MOBILE: Tabs   │ │            │ │                  │  │
│  │ [Config]       │ │            │ │                  │  │
│  │ [Training]     │ │            │ │                  │  │
│  │ [Explain]      │ │            │ │                  │  │
│  └────────────────┘ └────────────┘ └──────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Panel-by-Panel Guide

### LEFT PANEL: Configuration

#### Algorithm Selection
```
Algorithm
┌─────────────────────────────────┐
│ ▼ Random Forest                 │
└─────────────────────────────────┘

Options:
  • Random Forest - Ensemble, high accuracy
  • Logistic Regression - Linear, interpretable
  • SVM - Non-linear, complex patterns
  • XGBoost - Gradient boosting, fast
  • Neural Network - Deep learning, complex
```

#### Feature Selection
```
Feature Selection (3 selected)

✓ Annual Income (92%) ▓▓▓▓▓▓▓▓░░
  Numeric | Importance: 92%

✓ Performance Score (81%) ▓▓▓▓▓▓░░░
  Numeric | Importance: 81%

✓ Work Experience (78%) ▓▓▓▓▓░░░░
  Numeric | Importance: 78%

☐ Education Level (65%)
☐ Age (58%)
☐ Location (42%)
```

#### Hyperparameters
```
Hyperparameters

n_estimators: [100 ↕️]
  Range: 10 - 500
  Description: Number of trees in forest

max_depth: [10 ↕️]
  Range: 3 - 50
  Description: Max tree depth

min_samples_split: [2 ↕️]
  Range: 2 - 20
  Description: Min samples to split node
```

#### Train Button
```
[▶ Train Model]
✓ Ready when:
  - Algorithm selected
  - At least 1 feature chosen
  - Dataset loaded
```

### CENTER PANEL: Training Progress

#### Before Training
```
Select an algorithm and click Train
to begin model training.

Dataset info:
• Total rows: 5,000
• Features: 8
• Target: Binary (0, 1)
```

#### During Training
```
Training in progress...

⏱️ Epoch 4 / 10 Batch 128 / 256

Progress:
████████░░ 45%

Metrics (current):
• Accuracy: 0.82
• Loss: 0.35
• Speed: 1250 samples/sec

Estimated time: 5min 30sec
```

#### After Training
```
✅ Training Complete!

Time: 2min 15sec

Final Metrics:
┌─────────────────────────┐
│ Accuracy:     86.4%     │
│ Precision:    82.3%     │
│ Recall:       87.1%     │
│ F1 Score:     84.7%     │
└─────────────────────────┘

[📊 View Analysis] [💾 Save Model]
```

### RIGHT PANEL: Model Explanation

#### Feature Importance
```
Feature Importance

Annual Income        ▓▓▓▓▓▓░░ 34.2%
Performance Score    ▓▓▓▓░░░░ 28.7%
Experience           ▓▓▓░░░░░ 19.8%
Education            ▓▓░░░░░░ 15.6%
Job Satisfaction     ▓░░░░░░░  8.9%
```

#### SHAP Values
```
SHAP Values - How Features Impact Predictions

Feature              +Positive -Negative Net Effect
Annual Income        +0.23     -0.12     +0.11 ↑
Performance          +0.19     -0.08     +0.11 ↑
Experience           +0.15     -0.09     +0.06 ↑
Education            +0.12     -0.07     +0.05 ↑
Satisfaction         +0.08     -0.05     +0.03 ↑
```

#### Prediction Breakdown
```
How Model Makes Predictions

Positive Factors (68%)
└─ Higher income increases prediction

Negative Factors (22%)
└─ Lower satisfaction decreases prediction

Neutral Factors (10%)
└─ Minimal impact factors
```

#### Model Behavior
```
Model Insights

Strengths:
✓ Captures complex relationships
✓ Handles non-linear patterns
✓ Robust to noise

Limitations:
⚠ May not capture recent trends
⚠ Needs retraining with new data
⚠ Performance varies by subset

Recommendations:
→ Monitor predictions regularly
→ Consider feature engineering
→ Validate on new data samples
→ Document assumptions
```

## Algorithm Comparison

```
┌──────────────────┬────────────┬──────────┬──────────┬──────────┐
│ Algorithm        │ Speed      │ Accuracy │ Training │ Explain  │
├──────────────────┼────────────┼──────────┼──────────┼──────────┤
│ Random Forest    │ ★★★☆☆     │ ★★★★☆   │ Medium   │ ★★★★☆   │
│ Logistic Reg.    │ ★★★★★     │ ★★★☆☆   │ Fast     │ ★★★★★   │
│ SVM              │ ★★☆☆☆     │ ★★★★☆   │ Slow     │ ★★☆☆☆   │
│ XGBoost          │ ★★★★☆     │ ★★★★★   │ Medium   │ ★★★☆☆   │
│ Neural Network   │ ★★☆☆☆     │ ★★★★☆   │ Slow     │ ★☆☆☆☆   │
└──────────────────┴────────────┴──────────┴──────────┴──────────┘
```

## Making Predictions

Once model is trained, use it to predict on new data:

```
Prediction Interface

Input Data:
┌──────────────────────────────────┐
│ Annual Income: [_____________]   │
│ Performance:   [_____________]   │
│ Experience:    [_____________]   │
│                                  │
│ [🔮 Predict]                    │
└──────────────────────────────────┘

Result:
┌──────────────────────────────────┐
│ Prediction: CLASS 1              │
│ Confidence: 84.2%                │
│ Probability:                     │
│   Class 0: 15.8%  ░░░░           │
│   Class 1: 84.2%  ▓▓▓▓▓▓         │
│                                  │
│ Explanation:                     │
│ The model predicts class 1 with  │
│ high confidence based on the     │
│ learned patterns from training   │
│ data. Key factors: income level  │
│ and performance score.           │
└──────────────────────────────────┘
```

## Common Tasks

### Task 1: Compare Algorithms
```
1. Train with Random Forest
   └─ Note the accuracy
2. Change algorithm to Logistic Regression
3. Train with same features
4. Compare accuracies
5. Choose best model
```

### Task 2: Feature Engineering
```
1. Train with initial features
2. Note which features are important
3. Add derived features (e.g., income/experience)
4. Train again
5. See if accuracy improves
```

### Task 3: Hyperparameter Tuning
```
1. Train with default parameters
2. Note accuracy
3. Adjust n_estimators (increase/decrease)
4. Train again
5. Find optimal value
```

### Task 4: Export Model
```
1. Train model
2. Click "Save Model" button
3. Model saved as:
   models/{model_id}.pkl
4. Can be used in other applications
```

## Tips & Tricks

### 🎯 Best Practices
- Start with Random Forest (robust, interpretable)
- Include top 5-10 features (avoid overfitting)
- Use 80/20 train/test split (default)
- Check feature importance first
- Compare multiple algorithms

### ⚡ Performance Tips
- Smaller datasets train faster
- Remove irrelevant features
- Use appropriate algorithm for data type
- Monitor training time and accuracy
- Save successful models

### 🔍 Debugging
- Check feature data types
- Look for missing values
- Verify dataset size
- Review feature distributions
- Check algorithm hyperparameter ranges

## Troubleshooting

| Problem | Cause | Solution |
|---------|-------|----------|
| "No dataset loaded" | Forgot to upload | Go to Q&A, upload CSV/Excel |
| "No features available" | Wrong chat selected | Reload page, select correct chat |
| "Training failed" | Bad hyperparameters | Use default values |
| "Low accuracy" | Wrong features | Add more relevant features |
| "Model not found" | Session expired | Retrain model |

## FAQ

**Q: How long does training take?**
A: Typically 1-30 seconds depending on data size and algorithm.

**Q: Can I train multiple models?**
A: Yes! Each model is saved independently.

**Q: What if accuracy is low?**
A: Try different features, algorithm, or hyperparameters.

**Q: Can I use trained models in production?**
A: Yes! Models are saved as pickle files for deployment.

**Q: What happens if I change features mid-training?**
A: Training restarts with new configuration.

---

## Visual Indicators Guide

```
Metric Colors:
🟢 Green (80-100%)  - Excellent
🟡 Yellow (60-80%)  - Good
🟠 Orange (40-60%)  - Fair
🔴 Red (0-40%)      - Poor

Status Icons:
✅ Success
⏳ Processing
⚠️  Warning
❌ Error
🔄 Loading
```

---

**Happy Model Building! 🚀**
