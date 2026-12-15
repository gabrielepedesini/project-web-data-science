# Presentation speech

Speaker 1 presents slides 1–6. Speaker 2 presents slides 7–12.

## Speaker 1

### Slide 1 — Research questions · 20 seconds

Good morning. Our project focuses on forecasting weekly retail sales at store level.

We want to answer two questions: **which method predicts weekly category sales most accurately**, and **does knowing future prices and promotions improve forecast accuracy?**

### Slide 2 — Dataset · 30 seconds

We use *Breakfast at the Frat*, a dataset provided by dunnhumby and described as inspired by real-world retail data.

It covers **156 weeks**, from January 2009 to January 2012, and includes data from **77 stores** across four US states. There are four product categories: Bag Snacks, Cold Cereal, Frozen Pizza and Oral Hygiene Products.

The original records are at product level. We add the units sold to obtain weekly category sales for each store.

### Slide 3 — Forecasting methods · 35 seconds

We compare four forecasting approaches.

**Naive** predicts next week’s sales using the latest observed week. It provides a simple benchmark.

**SARIMAX** is a statistical model fitted separately to each category and store, using past sales patterns.

**XGBoost** is a machine learning method based on decision trees. We train one model per category, using data from multiple stores.

Finally, **Timestral** is a pretrained time-series model. We use it *zero-shot*, meaning that we apply it without retraining it on our dataset.

### Slide 4 — Training and validation · 30 seconds

To evaluate the methods, we keep the data in chronological order. We use the first **130 weeks** for model selection and fitting, and the final **26 weeks** as the test period.

For SARIMAX, XGBoost and Timestral, we compare configurations using three validation folds. In each fold, the available history expands, and we select configurations based on their validation error.

We make rolling one-week forecasts: at each point, the models use sales observed up to the previous week.

### Slide 5 — Information settings · 25 seconds

We compare two information settings.

**Setting A** uses past sales and calendar information. **Setting B** adds prices and promotions for the week being predicted.

This lets us evaluate whether these additional inputs improve forecasts. However, setting B assumes that this information is known in advance. Naive uses only the latest sales observation.

### Slide 6 — Evaluation measures · 35 seconds

Our main metric is **MAE**, the average absolute difference between predicted and actual sales, measured in units. Lower is better.

We also use **WAPE**, which expresses total absolute error as a percentage of actual sales, and **RMSE**, which gives more weight to large errors.

Finally, **bias** shows whether forecasts tend to be too high or too low on average.

Now that we have introduced the data, methods and evaluation, my colleague will present the results.

## Speaker 2

### Slide 7

Timestral B has the lowest pooled MAE, at 33.21 units, compared with 40.93 for Naive. It also has the lowest average category WAPE. The two rankings can differ because they use different measures and category weights.

### Slide 8

The best method depends on the category. XGBoost B has the lowest WAPE for Bag Snacks and Oral Hygiene, Timestral B for Cold Cereal, and SARIMAX B for Frozen Pizza. WAPE expresses total absolute error as a percentage of total actual sales.

### Slide 9

This heatmap shows the percentage reduction in MAE from setting A to B. Blue indicates a reduction in error; red indicates an increase. Adding prices and promotions reduces MAE in nine of twelve method-category comparisons, assuming this information is known in advance.

### Slide 10

The left panel shows training and validation time for each method and setting. The right panel compares test accuracy and time: lower and further left means lower WAPE and shorter execution time. For setting B, the recorded test procedures took 3.84 seconds for XGBoost and 161.53 seconds for Timestral. These were local runs with different workloads and devices; the Naive timing is an earlier Colab record. Timestral timing used a separate history selection per setting, while the saved accuracy forecasts used a shared selection. The chart is descriptive, not a controlled speed benchmark.

### Slide 11

Timestral B reduces pooled MAE by 18.9 percent compared with Naive. XGBoost B offers an accuracy and time trade-off: its mean category WAPE is 17.49 percent versus 17.19 percent for Timestral B, with recorded test times of 3.84 and 161.53 seconds respectively. The best method varies by category. Forecast-week prices and promotions reduce MAE in nine of twelve comparisons; for Frozen Pizza, all three methods improve by 24 to 29.7 percent. These results assume commercial information is known in advance.

### Slide 12

The dataset covers only about three years, and the advance availability of commercial inputs is unverified. We also do not know whether Timestral encountered this dataset during pretraining.

Finally, because the test period was inspected during development before later model revisions, the results are exploratory.

Thank you.
