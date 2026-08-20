class Calculator {
    constructor(previousOperandTextElement, currentOperandTextElement) {
        this.previousOperandTextElement = previousOperandTextElement;
        this.currentOperandTextElement = currentOperandTextElement;
        this.mode = 'std';
        this.angleMode = 'DEG';
        this.tvm = { n: 0, iy: 0, pv: 0, pmt: 0, fv: 0 };
        this.isCptPressed = false;
        this.clear();
    }

    clear() {
        this.currentOperand = '0';
        this.previousOperand = '';
        this.operation = undefined;
        this.isCptPressed = false;
        // 在清除時也重置 TVM 變數，方便重新測試
        this.tvm = { n: 0, iy: 0, pv: 0, pmt: 0, fv: 0 };
        this.updateFinancialIndicator();
        this.updateTVMButtonStyles();
    }

    delete() {
        if (this.currentOperand === '0') return;
        this.currentOperand = this.currentOperand.toString().slice(0, -1);
        if (this.currentOperand === '') this.currentOperand = '0';
    }

    appendNumber(number) {
        if (number === '.' && this.currentOperand.includes('.')) return;
        if (this.currentOperand === '0' && number !== '.') {
            this.currentOperand = number.toString();
        } else {
            this.currentOperand = this.currentOperand.toString() + number.toString();
        }
    }

    chooseOperation(operation) {
        if (this.currentOperand === '' && this.previousOperand === '') return;
        if (this.currentOperand === '') {
            this.operation = operation;
            this.updateDisplay();
            return;
        }
        if (this.previousOperand !== '') {
            this.compute();
        }
        this.operation = operation;
        this.previousOperand = this.currentOperand;
        this.currentOperand = '';
    }

    compute() {
        let computation;
        const prev = parseFloat(this.previousOperand);
        const current = parseFloat(this.currentOperand);
        if (isNaN(prev) || isNaN(current)) return;
        switch (this.operation) {
            case '+':
                computation = prev + current;
                break;
            case '-':
                computation = prev - current;
                break;
            case '×':
                computation = prev * current;
                break;
            case '÷':
                if (current === 0) {
                    computation = 'Error';
                } else {
                    computation = prev / current;
                }
                break;
            case '%':
                computation = prev % current;
                break;
            case 'xʸ':
            case '^':
                computation = Math.pow(prev, current);
                break;
            default:
                return;
        }
        this.currentOperand = computation.toString();
        this.operation = undefined;
        this.previousOperand = '';
    }

    // ─── 科學計算方法 ───
    runScientificFunction(fn) {
        let current = parseFloat(this.currentOperand);
        if (isNaN(current) && fn !== 'pi' && fn !== 'e') return;

        switch (fn) {
            case 'sin':
                this.currentOperand = this.calculateTrig(Math.sin, current).toString();
                break;
            case 'cos':
                this.currentOperand = this.calculateTrig(Math.cos, current).toString();
                break;
            case 'tan':
                // 處理 tan(90) 等無窮大情況
                if (this.angleMode === 'DEG' && Math.abs(current % 180) === 90) {
                    this.currentOperand = 'Error';
                } else {
                    this.currentOperand = this.calculateTrig(Math.tan, current).toString();
                }
                break;
            case 'log':
                if (current <= 0) {
                    this.currentOperand = 'Error';
                } else {
                    this.currentOperand = Math.log10(current).toString();
                }
                break;
            case 'ln':
                if (current <= 0) {
                    this.currentOperand = 'Error';
                } else {
                    this.currentOperand = Math.log(current).toString();
                }
                break;
            case 'sqrt':
                if (current < 0) {
                    this.currentOperand = 'Error';
                } else {
                    this.currentOperand = Math.sqrt(current).toString();
                }
                break;
            case 'pi':
                this.currentOperand = Math.PI.toString();
                break;
            case 'e':
                this.currentOperand = Math.E.toString();
                break;
            default:
                return;
        }
        this.updateDisplay();
    }

    calculateTrig(trigFn, value) {
        if (this.angleMode === 'DEG') {
            const radians = value * (Math.PI / 180);
            const result = trigFn(radians);
            return Math.abs(result) < 1e-15 ? 0 : result;
        } else {
            return trigFn(value);
        }
    }

    toggleAngleMode() {
        this.angleMode = this.angleMode === 'DEG' ? 'RAD' : 'DEG';
        document.getElementById('angle-mode').innerText = this.angleMode;
    }

    // ─── 財務計算方法 (TVM) ───
    handleFinancialKey(key) {
        const val = parseFloat(this.currentOperand);
        
        if (this.isCptPressed) {
            // 計算模式
            this.computeTVM(key);
            this.isCptPressed = false;
        } else {
            // 輸入模式
            if (isNaN(val)) return;
            this.tvm[key] = val;
            
            // 擬真提示：在上一行顯示變數設定資訊，並閃爍目前數值
            this.previousOperandTextElement.innerText = `${key.toUpperCase()} = ${this.getDisplayNumber(val)}`;
            this.currentOperand = '0';
            
            this.updateDisplay();
            this.updateFinancialIndicator();
            this.updateTVMButtonStyles();
        }
    }

    computeTVM(target) {
        const N = parseFloat(this.tvm.n);
        const IY = parseFloat(this.tvm.iy);
        const r = IY / 100;
        const PV = parseFloat(this.tvm.pv);
        const PMT = parseFloat(this.tvm.pmt);
        const FV = parseFloat(this.tvm.fv);
        
        let result = 0;
        
        switch (target) {
            case 'fv':
                if (r === 0) {
                    result = -(PV + PMT * N);
                } else {
                    result = -(PV * Math.pow(1 + r, N) + PMT * (Math.pow(1 + r, N) - 1) / r);
                }
                this.tvm.fv = result;
                this.currentOperand = result.toFixed(2);
                break;
                
            case 'pv':
                if (r === 0) {
                    result = -(FV + PMT * N);
                } else {
                    result = -(FV + PMT * (Math.pow(1 + r, N) - 1) / r) / Math.pow(1 + r, N);
                }
                this.tvm.pv = result;
                this.currentOperand = result.toFixed(2);
                break;
                
            case 'pmt':
                if (r === 0) {
                    if (N === 0) {
                        this.currentOperand = 'Error';
                        return;
                    }
                    result = -(PV + FV) / N;
                } else {
                    const factor = (Math.pow(1 + r, N) - 1) / r;
                    result = -(PV * Math.pow(1 + r, N) + FV) / factor;
                }
                this.tvm.pmt = result;
                this.currentOperand = result.toFixed(2);
                break;
                
            case 'n':
                if (r === 0) {
                    if (PMT === 0) {
                        this.currentOperand = 'Error';
                        return;
                    }
                    result = -(PV + FV) / PMT;
                } else {
                    const numerator = PMT - FV * r;
                    const denominator = PV * r + PMT;
                    if (numerator <= 0 || denominator <= 0) {
                        this.currentOperand = 'Error';
                        this.updateDisplay();
                        return;
                    }
                    result = Math.log(numerator / denominator) / Math.log(1 + r);
                }
                this.tvm.n = result;
                this.currentOperand = result.toFixed(1);
                break;
                
            case 'iy':
                // 牛頓法求解 I/Y
                let guess = 0.05;
                let solved = false;
                for (let i = 0; i < 100; i++) {
                    let f, df;
                    if (guess === 0) {
                        f = PV + PMT * N + FV;
                        df = PMT * N;
                    } else {
                        const term = Math.pow(1 + guess, N);
                        f = PV * term + PMT * (term - 1) / guess + FV;
                        df = N * PV * Math.pow(1 + guess, N - 1) + 
                             PMT * (N * guess * Math.pow(1 + guess, N - 1) - (term - 1)) / (guess * guess);
                    }
                    
                    if (Math.abs(df) < 1e-12) break;
                    let nextGuess = guess - f / df;
                    if (Math.abs(nextGuess - guess) < 1e-8) {
                        guess = nextGuess;
                        solved = true;
                        break;
                    }
                    guess = nextGuess;
                }
                if (solved && !isNaN(guess)) {
                    this.tvm.iy = guess * 100;
                    this.currentOperand = (guess * 100).toFixed(2);
                } else {
                    this.currentOperand = 'Error';
                }
                break;
        }
        
        this.previousOperandTextElement.innerText = `CPT ${target.toUpperCase()}`;
        this.updateDisplay();
        this.updateFinancialIndicator();
        this.updateTVMButtonStyles();
    }

    computeSimpleInterest() {
        const N = parseFloat(this.tvm.n);
        const IY = parseFloat(this.tvm.iy);
        const PV = parseFloat(this.tvm.pv);
        
        if (isNaN(N) || isNaN(IY) || isNaN(PV)) {
            this.currentOperand = 'Error';
            this.updateDisplay();
            return;
        }
        
        const interest = Math.abs(PV) * (IY / 100) * N;
        const total = Math.abs(PV) + interest;
        
        this.previousOperandTextElement.innerText = `Int: ${interest.toFixed(2)}`;
        this.currentOperand = total.toFixed(2);
        this.updateDisplay();
    }

    computeAmortization() {
        const N = parseFloat(this.tvm.n);
        const IY = parseFloat(this.tvm.iy);
        const PV = Math.abs(parseFloat(this.tvm.pv));
        let PMT = Math.abs(parseFloat(this.tvm.pmt));
        
        if (isNaN(N) || isNaN(IY) || isNaN(PV) || N <= 0) {
            this.currentOperand = 'Error';
            this.updateDisplay();
            return;
        }
        
        const r = IY / 100;
        if (PMT === 0 && r !== 0) {
            const factor = (Math.pow(1 + r, N) - 1) / r;
            PMT = (PV * Math.pow(1 + r, N)) / factor;
        }
        
        const interestPaid = PV * r;
        const principalPaid = PMT - interestPaid;
        
        this.previousOperandTextElement.innerText = `Int: ${interestPaid.toFixed(2)}`;
        this.currentOperand = `Prin: ${principalPaid.toFixed(2)}`;
        this.updateDisplay();
    }

    updateFinancialIndicator() {
        const indicator = document.getElementById('financial-indicator');
        if (indicator) {
            indicator.innerText = `N:${this.tvm.n.toString().slice(0,5)} I/Y:${this.tvm.iy.toString().slice(0,5)} PV:${this.tvm.pv.toString().slice(0,5)} PMT:${this.tvm.pmt.toString().slice(0,5)} FV:${this.tvm.fv.toString().slice(0,5)}`;
        }
    }

    updateTVMButtonStyles() {
        const keys = ['n', 'iy', 'pv', 'pmt', 'fv'];
        keys.forEach(k => {
            const btn = document.querySelector(`[data-fin="${k}"]`);
            if (btn) {
                if (parseFloat(this.tvm[k]) !== 0) {
                    btn.classList.add('has-value');
                } else {
                    btn.classList.remove('has-value');
                }
            }
        });
    }

    getDisplayNumber(number) {
        if (number === 'Error') return number;
        const stringNumber = number.toString();
        const integerDigits = parseFloat(stringNumber.split('.')[0]);
        const decimalDigits = stringNumber.split('.')[1];
        let integerDisplay;
        if (isNaN(integerDigits)) {
            integerDisplay = '';
        } else {
            integerDisplay = integerDigits.toLocaleString('en', { maximumFractionDigits: 0 });
        }
        if (decimalDigits != null) {
            return `${integerDisplay}.${decimalDigits}`;
        } else {
            return integerDisplay;
        }
    }

    updateDisplay() {
        this.currentOperandTextElement.innerText = this.getDisplayNumber(this.currentOperand);
        if (this.operation != null) {
            this.previousOperandTextElement.innerText = 
                `${this.getDisplayNumber(this.previousOperand)} ${this.operation}`;
        } else if (this.isCptPressed) {
            this.previousOperandTextElement.innerText = 'COMPUTE...';
        }
    }
}

// ─── 元素選取與實例化 ───
const numberButtons = document.querySelectorAll('[data-number]');
const operationButtons = document.querySelectorAll('[data-action="operator"]');
const equalsButton = document.querySelector('[data-action="calculate"]');
const deleteButton = document.querySelector('[data-action="delete"]');
const clearButton = document.querySelector('[data-action="clear"]');
const previousOperandTextElement = document.getElementById('previous-operand');
const currentOperandTextElement = document.getElementById('current-operand');
const modeButtons = document.querySelectorAll('.mode-btn');
const calculatorEl = document.querySelector('.calculator');
const angleModeIndicator = document.getElementById('angle-mode');
const financialIndicator = document.getElementById('financial-indicator');

const calculator = new Calculator(previousOperandTextElement, currentOperandTextElement);

// ─── 模式切換邏輯 ───
modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        // 更新 UI 按鈕狀態
        modeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const mode = btn.dataset.mode;
        calculator.mode = mode;
        
        // 更新計算機外殼 Class 以觸發 CSS 展開與變形動畫
        calculatorEl.className = 'calculator'; // 重設
        if (mode === 'sci') {
            calculatorEl.classList.add('mode-sci');
            angleModeIndicator.classList.remove('hidden');
            financialIndicator.classList.add('hidden');
        } else if (mode === 'fin') {
            calculatorEl.classList.add('mode-fin');
            angleModeIndicator.classList.add('hidden');
            financialIndicator.classList.remove('hidden');
            calculator.updateFinancialIndicator();
            calculator.updateTVMButtonStyles();
        } else {
            calculatorEl.classList.add('mode-std');
            angleModeIndicator.classList.add('hidden');
            financialIndicator.classList.add('hidden');
        }
        
        // 切換模式時重設顯示但保留目前數值
        calculator.previousOperandTextElement.innerText = '';
        calculator.isCptPressed = false;
        calculator.updateDisplay();
    });
});

// ─── 科學計算按鍵綁定 ───
const sciButtons = document.querySelectorAll('[data-fn]');
sciButtons.forEach(button => {
    button.addEventListener('click', () => {
        const fn = button.dataset.fn;
        if (fn === 'angle') {
            calculator.toggleAngleMode();
        } else {
            calculator.runScientificFunction(fn);
        }
    });
});

// ─── 財務計算按鍵綁定 ───
const finButtons = document.querySelectorAll('[data-fin]');
finButtons.forEach(button => {
    button.addEventListener('click', () => {
        const action = button.dataset.fin;
        if (action === 'cpt') {
            calculator.isCptPressed = true;
            calculator.updateDisplay();
        } else if (action === 'simple') {
            calculator.computeSimpleInterest();
        } else if (action === 'amort') {
            calculator.computeAmortization();
        } else {
            calculator.handleFinancialKey(action);
        }
    });
});

// ─── 基礎計算按鍵綁定 ───
numberButtons.forEach(button => {
    button.addEventListener('click', () => {
        calculator.appendNumber(button.innerText);
        calculator.updateDisplay();
    });
});

operationButtons.forEach(button => {
    button.addEventListener('click', () => {
        calculator.chooseOperation(button.innerText);
        calculator.updateDisplay();
    });
});

equalsButton.addEventListener('click', button => {
    calculator.compute();
    calculator.updateDisplay();
});

clearButton.addEventListener('click', button => {
    calculator.clear();
    calculator.updateDisplay();
});

deleteButton.addEventListener('click', button => {
    calculator.delete();
    calculator.updateDisplay();
});

// ─── 鍵盤支援 ───
document.addEventListener('keydown', function(event) {
    let key = event.key;
    if (/[0-9\.]/.test(key)) {
        calculator.appendNumber(key);
        calculator.updateDisplay();
    } else if (key === '+' || key === '-') {
        calculator.chooseOperation(key);
        calculator.updateDisplay();
    } else if (key === '*') {
        calculator.chooseOperation('×');
        calculator.updateDisplay();
    } else if (key === '/') {
        calculator.chooseOperation('÷');
        calculator.updateDisplay();
    } else if (key === '%') {
        calculator.chooseOperation('%');
        calculator.updateDisplay();
    } else if (key === 'Enter' || key === '=') {
        calculator.compute();
        calculator.updateDisplay();
    } else if (key === 'Backspace') {
        calculator.delete();
        calculator.updateDisplay();
    } else if (key === 'Escape') {
        calculator.clear();
        calculator.updateDisplay();
    }
});
