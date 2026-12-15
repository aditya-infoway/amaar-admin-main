import ExcelJS from "exceljs";
import { Country, State, City } from "country-state-city";

type Col = {
  label: string;
  key: string;
  required?: boolean;
  width: number;
  numeric?: boolean;
};

// Form ke saare fields (Print Name auto = Account Name, State Code auto = State se)
export const COLUMNS: Col[] = [
  { label: "Account Name", key: "accountName", required: true, width: 28 },
  { label: "Group", key: "groupName", required: true, width: 24 },
  { label: "Opening Balance", key: "openingBalance", width: 16, numeric: true },
  { label: "Dr/Cr", key: "drOrCr", required: true, width: 10 },
  { label: "Country", key: "countryName", required: true, width: 16 },
  { label: "State", key: "stateName", required: true, width: 16 },
  { label: "District", key: "districtName", required: true, width: 18 },
  { label: "Taluka", key: "talukaName", required: true, width: 18 },
  { label: "City", key: "cityName", required: true, width: 18 },
  { label: "Area", key: "area", required: true, width: 20 },
  { label: "Address Line 1", key: "addressLine1", required: true, width: 28 },
  { label: "Address Line 2", key: "addressLine2", width: 28 },
  { label: "Pincode", key: "pincode", required: true, width: 12 },
  { label: "Phone", key: "phoneNo", width: 14 },
  { label: "Mobile", key: "mobileNo", required: true, width: 14 },
  { label: "Email", key: "email", width: 24 },
  { label: "Contact Person", key: "contactPersonName", width: 20 },
  { label: "Birthday On (YYYY-MM-DD)", key: "birthdayOn", width: 22 },
  { label: "Anniversary (YYYY-MM-DD)", key: "anniversary", width: 22 },
  { label: "Bank Account No", key: "bankAccountNo", width: 20 },
  { label: "Bank Name", key: "bankName", width: 18 },
  { label: "IFSC Code", key: "ifscCode", width: 14 },
  { label: "Branch", key: "branchName", width: 18 },
  { label: "GST No", key: "gstNo", width: 20 },
  { label: "PAN Card", key: "panCard", width: 14 },
  { label: "Aadhar Card No", key: "aadharCardNo", width: 16 },
  { label: "Status", key: "status", width: 12 },
];

// normalize: "Account Name *" / "account name" -> "account name"
export const normHeader = (s: string) =>
  String(s ?? "")
    .replace(/\*/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

// Excel header -> payload key
export const IMPORT_COLUMNS: Record<string, string> = Object.fromEntries(
  COLUMNS.map((c) => [normHeader(c.label), c.key]),
);

const MAX_ROWS = 1000;

// Kin countries ki cities Excel me daalni hain.
// null = sab countries (file badi + generate hone me time lagega)
// ["IN"] = sirf India ki cities (fast). Baaki countries me City dropdown me state ka naam hi aayega.
const CITY_COUNTRY_CODES: string[] | null = null;
const getCityCountryCodes = (): string[] | null => CITY_COUNTRY_CODES;

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name);

/**
 * Hidden "Lists" sheet ka geo data (Country -> State -> City).
 *
 *  B  : Countries (Country dropdown ke liye)
 *  F,G: Country | State   (country ke hisaab se grouped)
 *  I,J: "Country|State" | City   (state ke hisaab se grouped)
 *
 * Dependent dropdown OFFSET + MATCH + COUNTIF se chalta hai (named range ki zaroorat nahi).
 */
const writeGeoLists = (lists: ExcelJS.Worksheet) => {
  const countries = [...Country.getAllCountries()].sort(byName);

  // state list: countryCode -> states
  const statesByCountry = new Map<string, ReturnType<typeof State.getAllStates>>();
  State.getAllStates().forEach((s) => {
    const arr = statesByCountry.get(s.countryCode) || [];
    arr.push(s);
    statesByCountry.set(s.countryCode, arr);
  });

  // city list: "countryCode|stateCode" -> unique city names
  const cityMap = new Map<string, Set<string>>();
  const cityCountryCodes = getCityCountryCodes();
  const cityRows = cityCountryCodes
    ? cityCountryCodes.flatMap((cc) => City.getCitiesOfCountry(cc) || [])
    : City.getAllCities();
  cityRows.forEach((c) => {
    const k = `${c.countryCode}|${c.stateCode}`;
    if (!cityMap.has(k)) cityMap.set(k, new Set());
    cityMap.get(k)!.add(c.name);
  });

  lists.getCell("B1").value = "Countries";
  lists.getCell("F1").value = "Country";
  lists.getCell("G1").value = "State";
  lists.getCell("I1").value = "Country|State";
  lists.getCell("J1").value = "City";

  let sRow = 2;
  let cRow = 2;

  countries.forEach((country, i) => {
    lists.getCell(`B${i + 2}`).value = country.name;

    const states = [...(statesByCountry.get(country.isoCode) || [])].sort(
      byName,
    );
    // Agar country ke koi states nahi hain to country ka naam hi state maan lo (dropdown khali na rahe)
    const stateRows = states.length
      ? states.map((s) => ({ name: s.name, code: s.isoCode }))
      : [{ name: country.name, code: "" }];

    stateRows.forEach((s) => {
      lists.getCell(`F${sRow}`).value = country.name;
      lists.getCell(`G${sRow}`).value = s.name;
      sRow++;

      const set = cityMap.get(`${country.isoCode}|${s.code}`);
      // Agar state ki city nahi mili to state ka naam hi city list me daal do
      const cities =
        set && set.size
          ? Array.from(set).sort((a, b) => a.localeCompare(b))
          : [s.name];

      const key = `${country.name}|${s.name}`;
      cities.forEach((cityName) => {
        lists.getCell(`I${cRow}`).value = key;
        lists.getCell(`J${cRow}`).value = cityName;
        cRow++;
      });
    });
  });

  return { countryEnd: Math.max(countries.length, 1) + 1 };
};

const buildWorkbook = (groupNames: string[], withSample: boolean) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Accounts");
  const lists = wb.addWorksheet("Lists", { state: "hidden" });

  // ---- hidden list sheet (Group dropdown) ----
  lists.getCell("A1").value = "Groups";
  groupNames.forEach((g, i) => (lists.getCell(`A${i + 2}`).value = g));
  const groupEnd = Math.max(groupNames.length, 1) + 1;

  // ---- hidden list sheet (Country / State / City) ----
  const { countryEnd } = writeGeoLists(lists);

  // ---- header (normal, bina color/bold ke) ----
  ws.columns = COLUMNS.map((c) => ({ key: c.key, width: c.width }));
  const headerRow = ws.getRow(1);
  COLUMNS.forEach((c, i) => {
    headerRow.getCell(i + 1).value = c.required ? `${c.label} *` : c.label;
  });
  ws.views = [{ state: "frozen", ySplit: 1 }];

  // ---- text format (leading zeros / long numbers safe) ----
  COLUMNS.forEach((c, i) => {
    if (!c.numeric) ws.getColumn(i + 1).numFmt = "@";
  });

  // ---- dropdowns ----
  const colIdx = (key: string) => COLUMNS.findIndex((c) => c.key === key) + 1;
  const letter = (n: number) => ws.getColumn(n).letter;
  const groupCol = letter(colIdx("groupName"));
  const drCrCol = letter(colIdx("drOrCr"));
  const statusCol = letter(colIdx("status"));
  const countryCol = letter(colIdx("countryName"));
  const stateCol = letter(colIdx("stateName"));
  const districtCol = letter(colIdx("districtName"));
  const talukaCol = letter(colIdx("talukaName"));
  const cityCol = letter(colIdx("cityName"));

  for (let r = 2; r <= MAX_ROWS + 1; r++) {
    ws.getCell(`${groupCol}${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [`Lists!$A$2:$A$${groupEnd}`],
      showErrorMessage: true,
      errorStyle: "stop",
      errorTitle: "Invalid Group",
      error: "Select a group from the dropdown.",
    };
    ws.getCell(`${drCrCol}${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ['"DR,CR"'],
      showErrorMessage: true,
      errorStyle: "stop",
      errorTitle: "Invalid Dr/Cr",
      error: "Select DR or CR.",
    };
    ws.getCell(`${statusCol}${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: ['"Active,Inactive"'],
      showErrorMessage: true,
      errorStyle: "stop",
      errorTitle: "Invalid Status",
      error: "Select Active or Inactive.",
    };

    // Country (sab countries)
    ws.getCell(`${countryCol}${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [`Lists!$B$2:$B$${countryEnd}`],
      showErrorMessage: true,
      errorStyle: "stop",
      errorTitle: "Invalid Country",
      error: "Select a country from the dropdown.",
    };

    // State — selected Country ke states
    const cKey = `$${countryCol}${r}`;
    const sKey = `$${stateCol}${r}`;
    ws.getCell(`${stateCol}${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      formulae: [
        `OFFSET(Lists!$G$1,MATCH(${cKey},Lists!$F:$F,0)-1,0,COUNTIF(Lists!$F:$F,${cKey}),1)`,
      ],
      showErrorMessage: true,
      errorStyle: "stop",
      errorTitle: "Invalid State",
      error: "Pehle Country select karo, phir us country ka State dropdown se chuno.",
    };

    // District / Taluka / City — selected State ki cities (teeno me same list)
    const cityFormula = `OFFSET(Lists!$J$1,MATCH(${cKey}&"|"&${sKey},Lists!$I:$I,0)-1,0,COUNTIF(Lists!$I:$I,${cKey}&"|"&${sKey}),1)`;
    (
      [
        [districtCol, "District"],
        [talukaCol, "Taluka"],
        [cityCol, "City"],
      ] as const
    ).forEach(([col, name]) => {
      ws.getCell(`${col}${r}`).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: [cityFormula],
        showErrorMessage: true,
        errorStyle: "stop",
        errorTitle: `Invalid ${name}`,
        error: `Pehle Country aur State select karo, phir ${name} dropdown se chuno.`,
      };
    });
  }

  // ---- sample rows (import se pehle user ko delete karni hain) ----
  if (withSample) {
    const g =
      groupNames.find((n) => /customer/i.test(n)) || groupNames[0] || "";
    const base = {
      groupName: g,
      openingBalance: 0,
      drOrCr: "DR",
      countryName: "India",
      stateName: "Gujarat",
      districtName: "Junagadh",
      talukaName: "Junagadh",
      cityName: "Junagadh",
      pincode: "362001",
      status: "Active",
    };
    [
      {
        ...base,
        accountName: "Sample Customer One",
        area: "Station Road",
        addressLine1: "12, Main Bazar",
        addressLine2: "Near Clock Tower",
        phoneNo: "0285255555",
        mobileNo: "9876543210",
        email: "sample1@example.com",
        contactPersonName: "Ramesh Patel",
        birthdayOn: "1990-05-20",
        anniversary: "2015-02-14",
        bankAccountNo: "123456789012",
        bankName: "State Bank of India",
        ifscCode: "SBIN0001234",
        branchName: "Junagadh",
        gstNo: "24ABCDE1234F1Z5",
        panCard: "ABCDE1234F",
        aadharCardNo: "123456789012",
      },
      {
        ...base,
        accountName: "Sample Customer Two",
        openingBalance: 5000,
        area: "Madhuram",
        addressLine1: "45, Green Park",
        mobileNo: "9123456780",
      },
      {
        ...base,
        accountName: "Sample Customer Three",
        openingBalance: 2500,
        districtName: "Ahmedabad",
        talukaName: "Ahmedabad",
        cityName: "Ahmedabad",
        area: "Navrangpura",
        addressLine1: "7, Law Garden Road",
        addressLine2: "Opp. City Mall",
        pincode: "380009",
        phoneNo: "07926565656",
        mobileNo: "9988776655",
        email: "sample3@example.com",
        contactPersonName: "Kiran Shah",
        birthdayOn: "1988-11-03",
        anniversary: "2013-12-08",
        bankAccountNo: "987654321098",
        bankName: "HDFC Bank",
        ifscCode: "HDFC0001234",
        branchName: "Navrangpura",
        gstNo: "24AABCU9603R1ZX",
        panCard: "AABCU9603R",
        aadharCardNo: "987654321098",
      },
    ].forEach((row, i) => {
      // addRow() nahi: dropdown rows (2..1001) pehle se bani hain, to wo row 1002 pe chala jata hai
      const excelRow = ws.getRow(i + 2);
      Object.entries(row).forEach(([key, value]) => {
        const idx = colIdx(key);
        if (idx > 0) excelRow.getCell(idx).value = value as ExcelJS.CellValue;
      });
    });
  }

  return wb;
};

const save = async (wb: ExcelJS.Workbook, fileName: string) => {
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
};

// Template = headers + dropdowns + sample rows (ek hi file)
export const downloadAccountTemplate = (groupNames: string[]) =>
  save(buildWorkbook(groupNames, true), "account-import-template.xlsx");