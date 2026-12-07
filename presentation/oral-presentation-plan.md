# Oral presentation plan

## Objective and timing

Present the research question, experimental setup and main findings in six minutes. Use six slides, including the cover, and switch speakers once. Speaker 1 presents slides 1–3; Speaker 2 presents slides 4–6. Allow approximately three minutes per speaker.

| Slide | Topic | Time | Speaker |
| --- | --- | --- | --- |
| 1 | Title and research question | 20 seconds | 1 |
| 2 | Dataset and preparation | 60 seconds | 1 |
| 3 | Methods and forecasting protocol | 100 seconds | 1 |
| 4 | Overall and category results | 70 seconds | 2 |
| 5 | Price and promotion information | 65 seconds | 2 |
| 6 | Conclusions and limitations | 45 seconds | 2 |
| **Total** | | **6 minutes** | |

## Slide 1 — Weekly retail sales forecasting

**Purpose:** Introduce the research question immediately.

**On the slide:**

- Which method predicts category sales most accurately?
- Do prices and promotions improve forecasts?
- Presenters' names and course

**Suggested speech:**

> Our project studies weekly sales forecasting at store level. We compare four forecasting methods and investigate whether knowing future prices and promotions improves accuracy.

## Slide 2 — From product records to weekly category sales

**Purpose:** Explain the dataset and the unit being forecast.

**On the slide:** 

Add three figures: **156 weeks**, **4 categories**, and **303 eligible category-store series**. Name the four categories: Bag Snacks, Cold Cereal, Frozen Pizza and Oral Hygiene Products.

**Suggested speech:**

> We use dunnhumby's Breakfast at the Frat dataset, which the provider describes as real-world. It contains weekly product-level sales and commercial information across stores. The data cover 156 weeks and four product categories. After applying our coverage rule, the comparison includes 303 category-store series.
>
> For each category-store-week, we also summarize prices and promotions across recorded products.

## Slide 3 — Four methods, one shared forecasting protocol

**Purpose:** Explain what is being compared and how the evaluation works.

**On the slide:** Use four short method descriptions:

| Method | Main idea |
| --- | --- |
| Naive | Predict the latest observed sales |
| SARIMAX | Fit a separate model to each category-store series |
| XGBoost | Fit one model per category across eligible stores |
| Timestral | Apply a pretrained model zero-shot to each series |

Below, show a simple timeline:

```text
Weeks 1–130: selection and fitting  →  Weeks 131–156: evaluation
                    Rolling one-week forecasts
```

Add the information settings:

- **A:** Sales history and calendar
- **B:** Setting A plus forecast-week price and promotion summaries

Include a small note: *Setting B assumes that commercial inputs are known in advance. Naive uses sales history only.*

**Suggested speech:**

> We compare four approaches. Naive uses the latest observed sales as a benchmark. SARIMAX is fitted separately for each category-store series. XGBoost learns across stores within a category, while Timestral is a pretrained model used zero-shot.
>
> All methods produce rolling one-week forecasts. At each forecast origin, we use only sales observed up to the preceding week. For the supported models, we compare setting A, based on sales history and calendar, with setting B, which adds price and promotion information for the forecast week.
>
> We use the first 130 weeks for selection and fitting and the final 26 weeks for evaluation. The primary metric is MAE: the average absolute forecast error in units sold.

**Handover:**

> Now that we have introduced the methods and the protocol, [name] will present the results.

## Slide 4 — Timestral B has the lowest overall MAE

**Purpose:** Answer the first research question while showing that the best method differs by category.

**On the slide:** Show the full table with values

Add: **Timestral B: approximately 18.9% lower MAE than Naive**.

Beside these values, use a small category summary:

| Category | Lowest MAE |
| --- | --- |
| Bag Snacks | XGBoost B |
| Cold Cereal | Timestral B |
| Frozen Pizza | SARIMAX B |
| Oral Hygiene Products | XGBoost B |

Alternatively, adapt [the category MAE figure](../latex-draft/technical-report_files/mae_by_category.png) for slide readability. Keep the complete figure as a backup if it is too dense when projected.

**Suggested speech:**

> Across all common observations, Timestral B has the lowest MAE, at 33.21 units. This is approximately 19% lower than the Naive benchmark. XGBoost B follows, at 34.23 units.
>
> However, the overall winner is not the best method in every category. XGBoost B has the lowest MAE for Bag Snacks and Oral Hygiene Products, Timestral B for Cold Cereal, and SARIMAX B for Frozen Pizza. The best method can therefore depend on the product category.

**If asked:** The comparison uses 7,861 common evaluable category-store-weeks across all methods and settings. The results are exploratory.

## Slide 5 — Commercial inputs improve accuracy in most comparisons

**Purpose:** Answer the second research question without claiming a causal effect.

**On the slide:** Use [the commercial-input MAE difference figure](../latex-draft/technical-report_files/commercial_input_mae_difference.png), enlarged enough to read, and highlight:

> **MAE decreases in 9 of 12 method-category comparisons**

Add a short note: *Conditional on knowing forecast-week commercial inputs in advance.*

**Suggested speech:**

> We compare each supported method with and without forecast-week price and promotion information. Adding these inputs reduces MAE in nine of the twelve method-category comparisons, but increases it in the other three.
>
> All three methods improve for Frozen Pizza and Oral Hygiene Products. Results are mixed for Bag Snacks and Cold Cereal. Bars to the right indicate a reduction in MAE.
>
> This comparison assumes that the commercial information is known when the forecast is made. We have not verified that this is always possible in practice.

## Slide 6 — Main conclusions and limitations

**Purpose:** Leave the audience with the answers and their limits.

**On the slide:** Use two short columns:

| Conclusions | Limitations |
| --- | --- |
| Timestral B has the lowest pooled MAE | About three years of data |
| The best method differs by category | Future commercial inputs may not be available |
| Commercial inputs help in 9 of 12 comparisons | Test results are exploratory |

Add a small note: *Timestral training-data overlap is unknown.*

**Suggested speech:**

> To conclude, Timestral B has the lowest overall MAE in our comparison, but the best method changes across categories. Price and promotion information improves accuracy in most, but not all, comparisons.
>
> The study has limitations: the dataset covers only around three years, and the availability of future commercial inputs has not been verified. We also inspected the test period during development, so these results are exploratory. Finally, we do not know whether Timestral encountered this dataset during pretraining.

## Backup slides and questions

Do not include the backup slides in the six-minute presentation. Show them only if relevant questions arise.

1. **Store-level errors and bias:** use [the store distribution](../latex-draft/technical-report_files/store_mae_distribution.png) and [the bias figure](../latex-draft/technical-report_files/forecast_bias_overall.png). Explain that pooled bias can hide positive and negative errors that cancel out.
2. **Runtime and model limitations:** use [the runtime figure](../latex-draft/technical-report_files/runtime_by_model.png). The recorded times cover different workloads and hardware, so they are not a controlled comparison of model speed.
3. **Validation and metrics:** be ready to describe the three expanding validation folds and explain MAE and WAPE in words. WAPE is undefined when total actual sales are zero.

## Design and rehearsal notes

- Use a single main point per slide, large text and a small number of values.
- Keep the existing clean style in [update2.pdf](update2.pdf) as a visual reference.
- Do not copy its results tables without checking them: that update focuses on Cold Cereal and contains earlier results that differ from the final common-sample comparison.
- Prefer a simplified category summary to a dense figure if the audience cannot read the full chart from a distance.
- Avoid screenshots of notebooks and full report tables.
- Rehearse with a timer, including the change of speaker and time to point to each visual. The suggested speech is a guide, not a timed recording; adjust wording after rehearsal.
- Do not claim that price and promotion inputs cause a sales increase, that the results are an independent final evaluation, or that Timestral saw the dataset during pretraining.
