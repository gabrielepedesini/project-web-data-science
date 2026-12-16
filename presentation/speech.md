# Presentation speech

Speaker 1 presents slides 1–6. Speaker 2 presents slides 7–12.

## Speaker 1

### Slide 1 — Research questions · 20 seconds

Good morning. In this project, we use time series forecasting to predict weekly category sales across retail stores.

We address two research questions: which forecasting method produces the most accurate predictions, and whether knowing future prices and promotions improves forecast accuracy.

### Slide 2 — Dataset · 30 seconds

The dataset we used is *Breakfast at the Frat*, by dunnhumby and containing real-world retail data.

It covers **156 weeks**, from 2009 to 2012, and includes data from **77 stores** across four US states. There are four product categories: Bag Snacks, Cold Cereal, Frozen Pizza and Oral Hygiene Products.

### Slide 3 — Forecasting methods · 35 seconds

We compare four approaches to time series forecasting.

The first is **Naive**: it predicts next week’s sales using the latest observed week. This gives us a simple benchmark.

The second is **SARIMAX**, a statistical model that uses past sales patterns. We fit a separate model for each store and product category.

The third is **XGBoost**, a machine learning method based on decision trees. For each category, we train one model using data from multiple stores.

Finally, **Timestral** is a pretrained time series model. We apply it *zero-shot*, meaning that we use it without retraining it on our dataset.

### Slide 4 — Information settings · 25 seconds

We compare two information settings.

**Setting A** uses past sales and calendar information. **Setting B** adds prices and promotions for the week being predicted, assuming this information is known in advance.

We divide the data in chronological order: the first **130 weeks** are used to develop the models, and the final **26 weeks** are used for evaluation.

### Slide 5 — Evaluation measures · 35 seconds

We use **MAE**, the average absolute difference between predicted and actual sales. Lower values are better.

We also use **WAPE**, which expresses total absolute error as a percentage of actual sales, and **RMSE**, which gives more weight to large errors.

Finally, **bias** shows whether forecasts tend to be too high or too low on average.

Now that we have introduced the data, methods and evaluation, my colleague will present the results.

## Speaker 2

### Slide 6

Timestral (B) has the lowest pooled MAE, at 33.21 units, compared with 40.93 for Naive. It also has the lowest pooled WAPE, at 17.02 percent. This combines absolute errors and sales across all categories.

### Slide 7

The best method depends on the category. XGBoost (B) has the lowest WAPE for Bag Snacks and Oral Hygiene, Timestral (B) for Cold Cereal, and SARIMAX (B) for Frozen Pizza. WAPE expresses total absolute error as a percentage of total actual sales.

### Slide 8

This heatmap shows the percentage reduction in MAE from setting A to B. Blue indicates a reduction in error; red indicates an increase. Adding prices and promotions reduces MAE in nine of twelve method-category comparisons, assuming this information is known in advance.

### Slide 9

The left panel shows training and validation time for each method and setting. The right panel compares test accuracy and time: lower and further left means lower WAPE and shorter execution time. For setting B, the recorded test procedures took 3.84 seconds for XGBoost and 161.53 seconds for Timestral. These were local runs with different workloads and devices; the Naive timing is an earlier Colab record. Timestral timing used a separate history selection per setting, while the saved accuracy forecasts used a shared selection. The chart is descriptive, not a controlled speed benchmark.

### Slide 10

Timestral (B) reduces pooled MAE by 18.9 percent compared with Naive. XGBoost (B) offers an accuracy and time trade-off: its pooled WAPE is 17.55 percent versus 17.02 percent for Timestral (B), with recorded test times of 3.84 and 161.53 seconds respectively. The best method varies by category. Forecast-week prices and promotions reduce MAE in nine of twelve comparisons; for Frozen Pizza, all three methods improve by 24 to 29.7 percent. These results assume commercial information is known in advance.

### Slide 11

The dataset covers only about three years, and the advance availability of commercial inputs is unverified. We also do not know whether Timestral encountered this dataset during pretraining.

Finally, because the test period was inspected during development before later model revisions, the results are exploratory.

Thank you.