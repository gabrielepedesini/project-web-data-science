"""
Convert the dunnhumby Excel workbook into CSVs with the standard library
"""

import csv
from datetime import datetime, timedelta
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "original" / "dunnhumby.xlsx"
DEST = ROOT / "data" / "raw"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
SHEETS = ("glossary", "stores", "products", "transactions")


def column_index(reference):
    # Excel cell references use letters for columns (A, B, ..., AA)
    result = 0
    for letter in re.match(r"[A-Z]+", reference).group():
        result = result * 26 + ord(letter) - ord("A") + 1
    return result - 1


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    with ZipFile(SOURCE) as archive:
        shared = ET.fromstring(archive.read("xl/sharedStrings.xml"))
        strings = ["".join(item.itertext()) for item in shared]
        for number, name in enumerate(SHEETS, 1):
            count = 0
            with archive.open(f"xl/worksheets/sheet{number}.xml") as source, (
                DEST / f"{name}.csv"
            ).open("w", encoding="utf-8", newline="") as output:
                writer = csv.writer(output)
                for _, row in ET.iterparse(source, events=("end",)):
                    if row.tag != NS + "row":
                        continue
                    # Introductory text precedes the actual column names
                    if int(row.attrib["r"]) <= (2 if number == 1 else 1):
                        row.clear()
                        continue
                    values = []
                    for cell in row.findall(NS + "c"):
                        index = column_index(cell.attrib["r"])
                        values.extend([""] * (index + 1 - len(values)))
                        value = cell.find(NS + "v")
                        content = value.text if value is not None else ""
                        if cell.get("t") == "s" and content:
                            content = strings[int(content)]
                        elif cell.get("t") == "inlineStr":
                            content = "".join(cell.itertext())
                        elif number == 4 and index == 0 and cell.get("s") == "4" and content:
                            # The transaction date is an Excel serial date with style 4
                            content = (datetime(1899, 12, 30) + timedelta(days=float(content))).date().isoformat()
                        values[index] = content
                    while values and not values[-1]:
                        values.pop()
                    if values:
                        writer.writerow(values)
                        count += 1
                    # Release each parsed row instead of retaining the whole worksheet
                    row.clear()
            print(f"{name}: {count} non-empty rows")


if __name__ == "__main__":
    main()
