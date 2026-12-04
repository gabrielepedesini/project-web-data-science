# Colab runtime measurements

This standalone copy measures the elapsed wall-clock time of the existing four-category model procedures. It contains four prepared category CSVs, the necessary scripts and copies of notebooks 05-08. It does not need the raw workbook or notebooks 01-04. The copies do not export forecasts.

## Run on Colab

1. Check the dataset licence and terms before uploading or sharing either the original or the derived data. The licence has not yet been verified.
2. Upload the contents of `colab` to `MyDrive/Colab Notebooks/WDS Project` in Google Drive, preserving its subfolders. Open a notebook from its `notebooks` folder in Google Colab.
3. Select the desired Colab runtime. Edit the folder path in the first code cell if necessary, then run that cell to mount Drive and install the dependencies for that method. Each method-specific requirements file uses `requirements-common.txt`; PyTorch and Timestral are installed only for Timestral. If Colab requests a runtime restart, restart and rerun the setup cell and the remaining cells in order. The pinned dependencies and Timestral download need internet access; their availability on a particular Colab runtime has not been verified.
4. Run each notebook in order from top to bottom. The validation must finish before the test phase. A completed phase writes `results/<method>_timing.json` on Drive; rerunning the same method overwrites that file. Copy or rename results if retaining multiple runs. A phase interrupted before completion has no completed timing.

The first 104 weeks are labelled training, the next 26 validation and the last 26 test. SARIMAX, XGBoost and Timestral instead use three expanding validation folds (weeks 53-78, 79-104 and 105-130) for selection. No separate split files are required.

## Interpret the timings

- Validation and test are totals across all four categories and, for the applicable models, both A and B settings. Validation includes candidate search and selection. Test includes final fitting where applicable and forecasting. Their different procedures and candidate counts mean these are end-to-end procedure times, not intrinsic model speeds.
- Naive has no selection or fitting. Each phase recomputes its history-based predictions through the end of that period, including the preceding history. Its validation reference is only weeks 105-130; it does not use three folds.
- Timestral model loading is outside the measured phases. It is zero-shot and test does not include training. The model may require credentials or acceptance of its terms. GPU timing synchronizes CUDA around each measured phase; GPU and CPU results have different hardware.
- Data reading and dependency installation are outside the measured phases. Model phase cells retain their original intermediate processing and displays. Times are affected by shared Colab resources, caching and runtime interruptions.
- The JSON records elapsed time and timestamp for each phase and the selected device. Also record the Colab runtime type and available RAM manually; CPU names may be absent. XGBoost and Timestral set one model thread; SARIMAX sets BLAS thread environment variables. Keep hardware and settings comparable, and repeat runs if feasible.
- Setting B remains conditional on future commercial inputs being known at the forecast origin. Timing runs do not establish an independent accuracy result.
