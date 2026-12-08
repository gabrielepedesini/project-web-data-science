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

The best method depends on the category. XGBoost B has the lowest MAE for Bag Snacks and Oral Hygiene, Timestral B for Cold Cereal, and SARIMAX B for Frozen Pizza.

### Slide 9

This slide compares the MAE of settings A and B. Green shows where B reduces error; red shows where it increases error. Adding prices and promotions reduces MAE in nine of twelve method-category comparisons.

### Slide 10

We also consider computational cost. The recorded test procedure took about six seconds for XGBoost and 270 seconds for Timestral. The workloads and hardware differ, so these times do not provide a controlled comparison of model speed.

### Slide 11

Timestral B leads overall, but no single method leads in every category. Forecast-week prices and promotions improve accuracy in most comparisons.

### Slide 12

The dataset covers only about three years, and the advance availability of commercial inputs is unverified. We also do not know whether Timestral encountered this dataset during pretraining.

Finally, because the test period was inspected during development before later model revisions, the results are exploratory.

Thank you.
