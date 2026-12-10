# Presentation speech

Speaker 1 presents slides 1–6. Speaker 2 presents slides 7–12.

## Speaker 1

### Slide 1

Good morning. Our project compares methods for forecasting weekly category sales in individual stores. We also investigate whether knowing future prices and promotions improves accuracy.

### Slide 2

We use dunnhumby's Breakfast at the Frat dataset. It covers 156 weeks, 77 US stores and four product categories. We aggregate product-level sales into a weekly series for each category and store.

### Slide 3

We compare four methods. Naive uses the latest observed sales as a benchmark. SARIMAX fits a statistical model to each series. XGBoost learns across stores within each category. Timestral is a pretrained model applied without retraining.

### Slide 4

We use the first 130 weeks for training, validation and final fitting, and the final 26 weeks for evaluation. For the models that require selection, we compare configurations using MAE across three expanding validation folds.

### Slide 5

We compare two information settings. Setting A uses past sales and calendar information. Setting B adds prices and promotions for the forecast week, assuming they are known in advance. Naive uses only the latest sales.

### Slide 6

Our main measure is MAE, the average absolute error in units sold. We also use WAPE to relate error to sales volume, RMSE to emphasize large errors, and bias to examine the average direction of errors.

My colleague will now present the results.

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
