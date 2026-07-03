let salary = 0;
let expenses = [];
let currency = "INR";
let rate = 1;
let expenseChart = null;

const salaryInput = document.getElementById("salary");
const expenseName = document.getElementById("expenseName");
const expenseAmount = document.getElementById("expenseAmount");
const currencySelect = document.getElementById("currency");
const addExpenseBtn = document.getElementById("addExpense");
const downloadPDFBtn = document.getElementById("downloadPDF");

const salaryDisplay = document.getElementById("salaryDisplay");
const expenseDisplay = document.getElementById("expenseDisplay");
const balanceDisplay = document.getElementById("balanceDisplay");
const expenseList = document.getElementById("expenseList");
const error = document.getElementById("error");
const banner = document.getElementById("warningBanner");

addExpenseBtn.addEventListener("click", addExpense);
currencySelect.addEventListener("change", changeCurrency);
downloadPDFBtn.addEventListener("click", downloadPDF);

window.addEventListener("load", () => {
    updateDashboard();
});

function addExpense() {
    error.textContent = "";

    salary = Number(salaryInput.value) || 0;
    const name = expenseName.value.trim();
    const amount = Number(expenseAmount.value) || 0;

    if (salary <= 0) {
        error.textContent = "Please enter a valid salary.";
        return;
    }
    if (!name) {
        error.textContent = "Expense name is required.";
        return;
    }
    if (amount <= 0) {
        error.textContent = "Expense amount must be greater than zero.";
        return;
    }

    expenses.push({ name, amount });
    expenseName.value = "";
    expenseAmount.value = "";
    updateDashboard();
}

function deleteExpense(index) {
    expenses.splice(index, 1);
    updateDashboard();
}

function getTotalExpense() {
    return expenses.reduce((sum, item) => sum + item.amount, 0);
}

function formatMoney(value) {
    const symbol = currency === "USD" ? "$" : "₹";
    return `${symbol}${(value * rate).toFixed(2)}`;
}

function updateDashboard() {
    const totalExpense = getTotalExpense();
    const balance = salary - totalExpense;

    salaryDisplay.textContent = formatMoney(salary);
    expenseDisplay.textContent = formatMoney(totalExpense);
    balanceDisplay.textContent = formatMoney(balance);
    balanceDisplay.style.color = balance < 0 ? "#ef4444" : "#22c55e";

    expenseList.innerHTML = expenses
        .map(
            (expense, index) => `
                <tr>
                    <td>${expense.name}</td>
                    <td>${formatMoney(expense.amount)}</td>
                    <td>
                        <button class="delete-btn" onclick="deleteExpense(${index})">Delete</button>
                    </td>
                </tr>`
        )
        .join("");

    banner.style.display = balance <= salary * 0.1 ? "block" : "none";
    banner.textContent = balance <= salary * 0.1 ? "⚠ Warning! Remaining Balance is below 10%." : "";

    updateChart(totalExpense, balance);
}

function updateChart(totalExpense, balance) {
    const ctx = document.getElementById("expenseChart");

    if (expenseChart) {
        expenseChart.destroy();
    }

    expenseChart = new Chart(ctx, {
        type: "pie",
        data: {
            labels: ["Expenses", "Balance"],
            datasets: [{
                data: [Math.max(totalExpense, 0), Math.max(balance, 0)],
                backgroundColor: ["#ef4444", "#22c55e"]
            }]
        }
    });
}

async function changeCurrency() {
    currency = currencySelect.value;

    if (currency === "INR") {
        rate = 1;
        updateDashboard();
        return;
    }

    try {
        const response = await fetch("https://open.er-api.com/v6/latest/INR");
        const data = await response.json();
        rate = data?.rates?.USD || 1;
        updateDashboard();
    } catch {
        rate = 1;
        currency = "INR";
        currencySelect.value = "INR";
        updateDashboard();
    }
}

function downloadPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    let y = 20;
    const totalExpense = getTotalExpense();
    const balance = salary - totalExpense;

    doc.setFontSize(20);
    doc.text("Cash Flow Report", 20, y);

    y += 15;
    doc.setFontSize(14);
    doc.text(`Salary: ${formatMoney(salary)}`, 20, y);

    y += 10;
    expenses.forEach((item, index) => {
        doc.text(`${index + 1}. ${item.name}: ${formatMoney(item.amount)}`, 20, y);
        y += 10;
    });

    y += 5;
    doc.text(`Total Expense: ${formatMoney(totalExpense)}`, 20, y);
    y += 10;
    doc.text(`Remaining Balance: ${formatMoney(balance)}`, 20, y);

    doc.save("CashFlowReport.pdf");
}

window.deleteExpense = deleteExpense;