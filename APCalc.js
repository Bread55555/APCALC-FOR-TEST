let PIXELS_PER_UNIT = 40;
let UNITS_PER_GRID_LINE = 2;
let canvasTop = 0;
let graphTopOffset = 0;
let zoomInButton;
let zoomOutButton;
let shiftLeftButton;
let shiftRightButton;
let shiftUpButton;
let shiftDownButton;
let graphSidePanel;
let graphShift = 0;
let graphVerticalShift = 0;
let tangentVisible = false;
let areaUnderCurveVisible = false;
let previousStepButton;
let nextStepButton;
let lowerBoundInput;
let upperBoundInput;
let derivativeSteps = [];
let derivativeStepsHeader = '';
let currentDerivativeStep = -1;
let currentStepsTitle = 'Derivative';
let generatorCategoryCheckboxes = [];
let generatorModeSelect;
let generatorProblemElement;
let generatorSolutionElement;
let generatorSolutionButton;
let currentGeneratedProblem = null;
let generatorSolutionVisible = false;
function setup() {
  const page_height = windowHeight;
  const page_width = windowWidth;
  createCanvas(page_width, page_height);
  const canvas = document.querySelector('canvas');
  canvasTop = canvas.getBoundingClientRect().top + window.scrollY;
  background('lightgrey');
  const functionEntryPanel = createDiv().class('function-entry-panel');
  functionEntryPanel.position(0, canvasTop + 15);
  createElement('label', 'Function:').parent(functionEntryPanel);
  Inputgraph = createInput().parent(functionEntryPanel);
  Inputgraph.attribute('aria-label', 'Function');
  createElement('label', 'Evaluate at:').parent(functionEntryPanel);
  Inputscope = createInput().parent(functionEntryPanel);
  Inputscope.attribute('aria-label', 'Evaluate at');
  createElement('label', 'Lower bound').parent(functionEntryPanel);
  lowerBoundInput = createInput('0').parent(functionEntryPanel);
  lowerBoundInput.attribute('aria-label', 'Lower bound');
  createElement('label', 'Upper bound').parent(functionEntryPanel);
  upperBoundInput = createInput('1').parent(functionEntryPanel);
  upperBoundInput.attribute('aria-label', 'Upper bound');
  graphTopOffset = functionEntryPanel.elt.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top;
  const graphLayout = getGraphLayout();
  functionEntryPanel.position(page_height / 2.5 - graphLayout.graphmiddle, canvasTop + 15);
  push();
  translate(page_height / 2.5, graphLayout.centerY);
  drawaxis();
  pop();
  const actionToolbar = createDiv().class('action-toolbar');

  const troubleshootingMenu = createElement('details').parent(actionToolbar);
  troubleshootingMenu.class('troubleshooting-menu');
  createElement('summary', 'Troubleshooting').parent(troubleshootingMenu);
  const troubleshootingContent = createDiv().class('troubleshooting-content').parent(troubleshootingMenu);
  createElement('p', 'Make sure you use multiplication (*) when multiplying non-numeral terms').parent(troubleshootingContent);
  createElement('p', 'Make sure you use parentheses for trigonometric functions').parent(troubleshootingContent);
  createElement('p', 'For inverse trigonometric functions, use the prefix "a" (e.g., "asin(x)" for arcsin(x)').parent(troubleshootingContent);
  createElement('p', 'represent roots as exponents (e.g., "x^(1/2)" for sqrt(x)').parent(troubleshootingContent);
  createElement('p', 'NOTE: for evaluating functions that have x raised to a function of x this program uses a shortcut outside of the method used in AP Calculus, as opposed to using the method in this program, take the natural log of both sides, and then differentiate implicitly').parent(troubleshootingContent);

  const resultsColumn = createDiv().class('results-column').parent(graphSidePanel);
  const stepControls = createDiv().class('step-controls').parent(resultsColumn);
  previousStepButton = createButton('Previous step').parent(stepControls);
  nextStepButton = createButton('Next step').parent(stepControls);
  stepsButton = createButton('Show derivative steps').parent(stepControls);
  integralStepsButton = createButton('Show integral steps').parent(stepControls);
  definiteIntegralButton = createButton('Show definite integral steps').parent(stepControls);
  previousStepButton.elt.disabled = true;
  nextStepButton.elt.disabled = true;
  previousStepButton.hide();
  nextStepButton.hide();

  outputText = createP('').parent(resultsColumn).class('step-output');
  outputText.style('white-space', 'pre-line');
  evaluateButton.mousePressed(() => {
    clearDerivativeSteps();
    evaluate();
    tangentVisible = false;
    areaUnderCurveVisible = false;
    displaygraph();
  });
  tangentButton.mousePressed(tangent);
  areaButton.mousePressed(DrawUnderCurve);
  stepsButton.mousePressed(stepbystep);
  integralStepsButton.mousePressed(integralStepByStep);
  definiteIntegralButton.mousePressed(definiteIntegralStepByStep);
  previousStepButton.mousePressed(() => {
    currentDerivativeStep = Math.max(0, currentDerivativeStep - 1);
    renderDerivativeStep();
  });
  nextStepButton.mousePressed(() => {
    currentDerivativeStep = Math.min(derivativeSteps.length - 1, currentDerivativeStep + 1);
    renderDerivativeStep();
  });
  initializeProblemGenerator(graphSidePanel);
}

function initializeProblemGenerator(panel) {
  const generatorMenu = createElement('section').parent(panel);
  generatorMenu.class('problem-generator-panel');
  createElement('h2', 'Practice problems').parent(generatorMenu);
  const content = createDiv().class('problem-generator-content').parent(generatorMenu);

  createElement('label', 'Problem type').parent(content);
  generatorModeSelect = createSelect().parent(content);
  generatorModeSelect.option('Derivative', 'derivative');
  generatorModeSelect.option('Integral', 'integral');
  generatorModeSelect.attribute('aria-label', 'Problem type');

  createElement('p', 'Include topics').class('generator-label').parent(content);
  const categories = createDiv().class('generator-categories').parent(content);
  generatorCategoryCheckboxes = [
    ['polynomials', 'Polynomials'],
    ['fractional', 'Fractional exponents'],
    ['exponentials', 'Exponentials'],
    ['quotients', 'Quotients'],
    ['trig', 'Trigonometric'],
    ['inverse-trig', 'Inverse trigonometric'],
    ['logarithms', 'Logarithms (including ln)']
  ].map(([id, label]) => {
    const checkbox = createCheckbox(label, true).parent(categories);
    checkbox.elt.querySelector('input').value = id;
    return { id, checkbox };
  });

  const generateButton = createButton('Generate problem').parent(content);
  generateButton.class('generator-button');
  generatorProblemElement = createDiv('Choose topics, then generate a problem.').class('generated-problem').parent(content);
  generatorSolutionButton = createButton('Show solution steps').parent(content);
  generatorSolutionButton.class('generator-button');
  generatorSolutionButton.elt.disabled = true;
  generatorSolutionElement = createDiv().class('generated-solution').parent(content);
  generatorSolutionElement.hide();

  generateButton.mousePressed(generatePracticeProblem);
  generatorSolutionButton.mousePressed(toggleGeneratedSolution);
}

function randomInteger(minimum, maximum) {
  return Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
}

function chooseRandom(values) {
  return values[randomInteger(0, values.length - 1)];
}

function reduceFraction(numerator, denominator) {
  if (denominator < 0) {
    numerator = -numerator;
    denominator = -denominator;
  }
  let left = Math.abs(numerator);
  let right = Math.abs(denominator);
  while (right !== 0) [left, right] = [right, left % right];
  const divisor = left || 1;
  return { numerator: numerator / divisor, denominator: denominator / divisor };
}

function fractionTex(numerator, denominator = 1) {
  const fraction = reduceFraction(numerator, denominator);
  if (fraction.denominator === 1) return String(fraction.numerator);
  return `\\frac{${fraction.numerator}}{${fraction.denominator}}`;
}

function exponentTex(numerator, denominator = 1) {
  const fraction = reduceFraction(numerator, denominator);
  if (fraction.numerator === 1 && fraction.denominator === 1) return 'x';
  return `x^{${fractionTex(fraction.numerator, fraction.denominator)}}`;
}

function powerTermTex(coefficientNumerator, coefficientDenominator, exponentNumerator, exponentDenominator = 1) {
  const coefficient = reduceFraction(coefficientNumerator, coefficientDenominator);
  const exponent = reduceFraction(exponentNumerator, exponentDenominator);
  if (exponent.numerator === 0) return fractionTex(coefficient.numerator, coefficient.denominator);
  const coefficientText = Math.abs(coefficient.numerator) === coefficient.denominator
    ? (coefficient.numerator < 0 ? '-' : '')
    : fractionTex(coefficient.numerator, coefficient.denominator);
  return `${coefficientText}${exponentTex(exponent.numerator, exponent.denominator)}`;
}

function formatPolynomialTerms(terms) {
  return terms
    .filter((term) => term.numerator !== 0)
    .map((term) => powerTermTex(term.numerator, term.denominator, term.exponent, term.exponentDenominator || 1))
    .join(' + ') || '0';
}

function randomLogBase() {
  return chooseRandom(['e', '2', '3', '5', '10']);
}

function logarithmTex(base, argument, absolute = false) {
  const formattedArgument = absolute
    ? `\\left|${argument}\\right|`
    : `\\left(${argument}\\right)`;
  return base === 'e'
    ? `\\ln${formattedArgument}`
    : `\\log_{${base}}${formattedArgument}`;
}

function generateProblemForCategory(category, mode) {
  if (category === 'polynomials') return generatePolynomialProblem(mode);
  if (category === 'fractional') return generateFractionalProblem(mode);
  if (category === 'exponentials') return generateExponentialProblem(mode);
  if (category === 'quotients') return generateQuotientProblem(mode);
  if (category === 'trig') return generateTrigonometricProblem(mode);
  if (category === 'logarithms') return generateLogarithmProblem(mode);
  return generateInverseTrigonometricProblem(mode);
}

function generatePolynomialProblem(mode) {
  const availableExponents = [1, 2, 3, 4, 5, 6];
  const exponents = Array.from({ length: 3 }, () =>
    availableExponents.splice(randomInteger(0, availableExponents.length - 1), 1)[0]
  ).sort((left, right) => right - left);
  const inputTerms = exponents.map((exponent) => ({
    numerator: randomInteger(1, 5),
    denominator: 1,
    exponent
  }));

  if (mode === 'derivative') {
    const resultTerms = inputTerms.map((term) => ({
      numerator: term.numerator * term.exponent,
      denominator: 1,
      exponent: term.exponent - 1
    }));
    return {
      question: `Differentiate \\(f(x) = ${formatPolynomialTerms(inputTerms)}\\).`,
      steps: [
        'Use the sum rule to separate the three terms, then apply the power rule to each one.',
        `\\(f'(x) = ${formatPolynomialTerms(resultTerms)}\\)`
      ]
    };
  }

  const resultTerms = inputTerms.map((term) => ({
    numerator: term.numerator,
    denominator: term.exponent + 1,
    exponent: term.exponent + 1
  }));
  return {
    question: `Evaluate \\(\\int ${formatPolynomialTerms(inputTerms)}\\,dx\\).`,
    steps: [
      'Use the sum rule, then apply the power rule to each of the three terms.',
      `\\(\\int ${formatPolynomialTerms(inputTerms)}\\,dx = ${formatPolynomialTerms(resultTerms)} + C\\)`
    ]
  };
}

function generateFractionalProblem(mode) {
  const exponent = chooseRandom([{ numerator: 1, denominator: 2 }, { numerator: 3, denominator: 2 }, { numerator: 5, denominator: 2 }, { numerator: 2, denominator: 3 }]);
  const coefficient = randomInteger(1, 4);
  const polynomialCoefficient = randomInteger(1, 5);
  const polynomialExponent = randomInteger(2, 4);
  const inputTerms = [
    { numerator: coefficient, denominator: 1, exponent: exponent.numerator, exponentDenominator: exponent.denominator },
    { numerator: polynomialCoefficient, denominator: 1, exponent: polynomialExponent }
  ];
  if (mode === 'derivative') {
    const derivativeExponent = reduceFraction(exponent.numerator - exponent.denominator, exponent.denominator);
    const resultTerms = [
      {
        numerator: coefficient * exponent.numerator,
        denominator: exponent.denominator,
        exponent: derivativeExponent.numerator,
        exponentDenominator: derivativeExponent.denominator
      },
      {
        numerator: polynomialCoefficient * polynomialExponent,
        denominator: 1,
        exponent: polynomialExponent - 1
      }
    ];
    return {
      question: `Differentiate \\(f(x) = ${formatPolynomialTerms(inputTerms)}\\).`,
      steps: [
        'Use the sum rule to differentiate the fractional-power term and polynomial term separately.',
        `For the fractional power, multiply by \\(${fractionTex(exponent.numerator, exponent.denominator)}\\) and subtract 1 from its exponent.`,
        `\\(f'(x) = ${formatPolynomialTerms(resultTerms)}\\)`
      ]
    };
  }

  const antiderivativeExponent = reduceFraction(exponent.numerator + exponent.denominator, exponent.denominator);
  const resultTerms = [
    {
      numerator: coefficient * exponent.denominator,
      denominator: exponent.numerator + exponent.denominator,
      exponent: antiderivativeExponent.numerator,
      exponentDenominator: antiderivativeExponent.denominator
    },
    {
      numerator: polynomialCoefficient,
      denominator: polynomialExponent + 1,
      exponent: polynomialExponent + 1
    }
  ];
  return {
    question: `Evaluate \\(\\int ${formatPolynomialTerms(inputTerms)}\\,dx\\).`,
    steps: [
      'Split the integral using the sum rule.',
      `Add 1 to the fractional exponent and divide by the new exponent; apply the usual power rule to the polynomial term.`,
      `\\(\\int ${formatPolynomialTerms(inputTerms)}\\,dx = ${formatPolynomialTerms(resultTerms)} + C\\)`
    ]
  };
}

function generateExponentialProblem(mode) {
  const coefficient = randomInteger(1, 4);
  const rate = randomInteger(1, 3);
  const power = randomInteger(2, 4);
  const exponent = rate === 1 ? 'x' : `${rate}x`;
  const exponential = `e^{${exponent}}`;
  if (mode === 'derivative') {
    return {
      question: `Differentiate \\(f(x) = ${coefficient}x^{${power}}${exponential}\\).`,
      steps: [
        'Use the product rule, then apply the power rule to the polynomial factor and the chain rule to the exponential factor.',
        `\\(f'(x) = ${coefficient}x^{${power}}(${rate}${exponential}) + ${coefficient}(${power}x^{${power - 1}})${exponential}\\)`,
        `\\(f'(x) = ${powerTermTex(coefficient * rate, 1, power)}${exponential} + ${powerTermTex(coefficient * power, 1, power - 1)}${exponential}\\)`
      ]
    };
  }

  const polynomialCoefficient = randomInteger(1, 5);
  return {
    question: `Evaluate \\(\\int (${coefficient}${exponential} + ${powerTermTex(polynomialCoefficient, 1, power)})\\,dx\\).`,
    steps: [
      'Split the sum into an exponential integral and a power-rule integral.',
      `Reverse the chain rule on \\(e^{${exponent}}\\) by dividing by \\(${rate}\\), then increase the polynomial exponent by 1.`,
      `\\(\\int (${coefficient}${exponential} + ${powerTermTex(polynomialCoefficient, 1, power)})\\,dx = ${fractionTex(coefficient, rate)}${exponential} + ${powerTermTex(polynomialCoefficient, power + 1, power + 1)} + C\\)`
    ]
  };
}

function generateQuotientProblem(mode) {
  const coefficient = randomInteger(1, 4);
  const constant = randomInteger(1, 5);
  const polynomialCoefficient = randomInteger(1, 5);
  const power = randomInteger(2, 4);
  const denominator = `x^2 + ${constant}`;
  if (mode === 'derivative') {
    return {
      question: `Differentiate \\(f(x) = \\frac{${coefficient}x}{${denominator}} + ${powerTermTex(polynomialCoefficient, 1, power)}\\).`,
      steps: [
        'Use the sum rule: differentiate the quotient and polynomial terms separately.',
        `Apply the quotient rule to the first term and the power rule to the second: \\(f'(x)=\\frac{${coefficient}(${denominator})-${coefficient}x(2x)}{(${denominator})^2} + ${powerTermTex(polynomialCoefficient * power, 1, power - 1)}\\).`,
        `\\(f'(x)=\\frac{${coefficient}(${constant}-x^2)}{(${denominator})^2} + ${powerTermTex(polynomialCoefficient * power, 1, power - 1)}\\)`
      ]
    };
  }

  const integral = `\\frac{${coefficient}}{2}\\ln(${denominator}) + ${powerTermTex(polynomialCoefficient, power + 1, power + 1)}`;
  return {
    question: `Evaluate \\(\\int (\\frac{${coefficient}x}{${denominator}} + ${powerTermTex(polynomialCoefficient, 1, power)})\\,dx\\).`,
    steps: [
      'Use the sum rule to separate the rational term from the polynomial term.',
      `For the rational term, let \\(u=x^2+${constant}\\), so \\(du=2x\\,dx\\); use the power rule on the other term.`,
      `\\(\\int (\\frac{${coefficient}x}{${denominator}} + ${powerTermTex(polynomialCoefficient, 1, power)})\\,dx = ${integral} + C\\)`
    ]
  };
}

function generateTrigonometricProblem(mode) {
  const coefficient = randomInteger(1, 4);
  const rate = randomInteger(1, 3);
  const power = randomInteger(2, 4);
  const inner = rate === 1 ? 'x' : `${rate}x`;
  const useSine = Math.random() < 0.5;
  const useSquaredTrig = Math.random() < 0.5;
  const trigFunction = useSine ? 'sin' : 'cos';

  if (mode === 'derivative') {
    if (useSquaredTrig) {
      const polynomialDerivative = powerTermTex(coefficient * power, 1, power - 1);
      const trigExpression = `\\${trigFunction}(${inner})`;
      const squaredTrig = `(${trigExpression})^2`;
      const trigDerivativeSign = useSine ? '+' : '-';
      const trigDerivative = powerTermTex(coefficient * 2 * rate, 1, power);
      const squaredTrigDerivative = useSine
        ? `${2 * rate}\\sin(${inner})\\cos(${inner})`
        : `-${2 * rate}\\cos(${inner})\\sin(${inner})`;
      return {
        question: `Differentiate \\(f(x) = ${coefficient}x^{${power}}${squaredTrig}\\).`,
        steps: [
          'Use the product rule on the polynomial factor and the squared trigonometric factor.',
          `Apply the outer power rule and inner chain rule: \\(\\frac{d}{dx}[(${trigExpression})^2] = ${squaredTrigDerivative}\\).`,
          `\\(f'(x) = ${polynomialDerivative}${squaredTrig} ${trigDerivativeSign} ${trigDerivative}\\sin(${inner})\\cos(${inner})\\)`
        ]
      };
    }

    const secondTerm = `${powerTermTex(coefficient * rate, 1, power)}${useSine ? `\\cos(${inner})` : `\\sin(${inner})`}`;
    return {
      question: `Differentiate \\(f(x) = ${coefficient}x^{${power}}\\${useSine ? 'sin' : 'cos'}(${inner})\\).`,
      steps: [
        'Use the product rule. Apply the power rule to the polynomial factor and the chain rule to the trigonometric factor.',
        `\\(f'(x) = ${powerTermTex(coefficient * power, 1, power - 1)}\\${useSine ? 'sin' : 'cos'}(${inner}) ${useSine ? '+' : '-'} ${secondTerm}\\)`
      ]
    };
  }

  const polynomialCoefficient = randomInteger(1, 5);
  const polynomialTerm = powerTermTex(polynomialCoefficient, 1, power);
  if (useSquaredTrig) {
    const squaredTrig = `(\\${trigFunction}(${inner}))^2`;
    const doubleRate = rate * 2;
    const doubleInner = doubleRate === 1 ? 'x' : `${doubleRate}x`;
    const reductionSign = useSine ? '-' : '+';
    const trigAntiderivative = `\\frac{${coefficient}}{2}x ${reductionSign} \\frac{${coefficient}}{${4 * rate}}\\sin(${doubleInner})`;
    const integral = `\\int (${coefficient}${squaredTrig} + ${polynomialTerm})\\,dx`;
    return {
      question: `Evaluate \\(${integral}\\).`,
      steps: [
        'Use the sum rule to separate the squared trigonometric term and the polynomial term.',
        useSine
          ? `Use \\(\\sin^2(u)=\\frac{1-\\cos(2u)}{2}\\), with \\(u=${inner}\\), then integrate each term.`
          : `Use \\(\\cos^2(u)=\\frac{1+\\cos(2u)}{2}\\), with \\(u=${inner}\\), then integrate each term.`,
        `\\(${integral} = ${trigAntiderivative} + ${powerTermTex(polynomialCoefficient, power + 1, power + 1)} + C\\)`
      ]
    };
  }

  const trigTerm = `${coefficient}\\${trigFunction}(${inner})`;
  const trigAnswer = useSine ? `-\\frac{${coefficient}}{${rate}}\\cos(${inner})` : `\\frac{${coefficient}}{${rate}}\\sin(${inner})`;
  return {
    question: `Evaluate \\(\\int (${trigTerm} + ${polynomialTerm})\\,dx\\).`,
    steps: [
      'Split the sum, then integrate the trigonometric and polynomial terms with their respective rules.',
      `Reverse the chain rule by dividing the trigonometric antiderivative by \\(${rate}\\), and use the power rule on \\(${polynomialTerm}\\).`,
      `\\(\\int (${trigTerm} + ${polynomialTerm})\\,dx = ${trigAnswer} + ${powerTermTex(polynomialCoefficient, power + 1, power + 1)} + C\\)`
    ]
  };
}

function generateInverseTrigonometricProblem(mode) {
  const coefficient = randomInteger(1, 4);
  const rate = randomInteger(1, 3);
  const power = randomInteger(2, 4);
  const inner = rate === 1 ? 'x' : `${rate}x`;
  const useArctan = Math.random() < 0.5;
  const functionName = useArctan ? '\\arctan' : '\\arcsin';
  const derivativeDenominator = useArctan
    ? `1+(${inner})^2`
    : `\\sqrt{1-(${inner})^2}`;
  const polynomialCoefficient = randomInteger(1, 5);
  if (mode === 'derivative') {
    return {
      question: `Differentiate \\(f(x) = ${coefficient}x^{${power}}${functionName}(${inner})\\).`,
      steps: [
        'Use the product rule, then apply the power rule and the inverse-trig chain rule.',
        `\\(f'(x) = ${powerTermTex(coefficient * power, 1, power - 1)}${functionName}(${inner}) + \\frac{${coefficient * rate}x^{${power}}}{${derivativeDenominator}}\\)`,
        useArctan ? 'The inverse tangent term is defined for all real x.' : `The inverse sine term requires \\(|${inner}|<1\\).`
      ]
    };
  }

  const integrand = useArctan
    ? `\\frac{${coefficient * rate}}{1+(${inner})^2}`
    : `\\frac{${coefficient * rate}}{\\sqrt{1-(${inner})^2}}`;
  const polynomialTerm = powerTermTex(polynomialCoefficient, 1, power);
  return {
    question: `Evaluate \\(\\int (${integrand} + ${polynomialTerm})\\,dx\\).`,
    steps: [
      'Use the sum rule to separate the inverse-trig derivative form and the polynomial term.',
      `Recognize \\(${integrand}\\) as the derivative of \\(${coefficient}${functionName}(${inner})\\); apply the power rule to \\(${polynomialTerm}\\).`,
      `\\(\\int (${integrand} + ${polynomialTerm})\\,dx = ${coefficient}${functionName}(${inner}) + ${powerTermTex(polynomialCoefficient, power + 1, power + 1)} + C\\)`
    ]
  };
}

function generateLogarithmProblem(mode) {
  const base = randomLogBase();
  const coefficient = randomInteger(1, 4);
  const rate = randomInteger(1, 4);
  const constant = randomInteger(1, 5);
  const polynomialCoefficient = randomInteger(1, 5);
  const power = randomInteger(2, 4);
  const linearInner = rate === 1 ? `x+${constant}` : `${rate}x+${constant}`;
  const logarithm = logarithmTex(base, linearInner);
  const logDerivativeDenominator = base === 'e'
    ? `(${linearInner})`
    : `(${linearInner})\\ln(${base})`;

  if (mode === 'derivative') {
    return {
      question: `Differentiate \\(f(x) = ${coefficient}${logarithm}\\).`,
      steps: [
        `Use the logarithm rule and chain rule. For base \\(${base}\\), the derivative contributes a factor of \\(${base === 'e' ? '1' : `1/\\ln(${base})`}\\).`,
        `The inner derivative of \\(${linearInner}\\) is \\(${rate}\\).`,
        `\\(f'(x) = \\frac{${coefficient * rate}}{${logDerivativeDenominator}}\\)`
      ]
    };
  }

  const polynomialTerm = powerTermTex(polynomialCoefficient, 1, power);
  const integrand = `\\frac{${coefficient * rate}}{${logDerivativeDenominator}} + ${polynomialTerm}`;
  const scaledLogarithm = `${coefficient === 1 ? '' : coefficient}${logarithmTex(base, linearInner, true)}`;
  return {
    question: `Evaluate \\(\\int (${integrand})\\,dx\\).`,
    steps: [
      'Split the sum into a logarithmic reverse-chain-rule integral and a polynomial power-rule integral.',
      `The factor \\(${rate}\\) in the numerator matches the derivative of \\(${linearInner}\\); the \\(\\ln(${base})\\) factor accounts for a non-natural log base.`,
      `\\(\\int (${integrand})\\,dx = ${scaledLogarithm} + ${powerTermTex(polynomialCoefficient, power + 1, power + 1)} + C\\)`
    ]
  };
}

function getCompositeInner(category) {
  if (category === 'polynomials') {
    return { expression: 'x^3+1', derivative: '3x^2' };
  }
  if (category === 'fractional') {
    return { expression: 'x^{5/3}+2', derivative: '\\frac{5}{3}x^{2/3}' };
  }
  if (category === 'exponentials') {
    return { expression: 'e^{2x}+1', derivative: '2e^{2x}' };
  }
  if (category === 'quotients') {
    return { expression: '\\frac{x}{x^2+1}', derivative: '\\frac{1-x^2}{(x^2+1)^2}' };
  }
  if (category === 'trig') {
    return Math.random() < 0.5
      ? { expression: '\\sin(2x)', derivative: '2\\cos(2x)' }
      : { expression: '\\cos(2x)', derivative: '-2\\sin(2x)' };
  }
  if (category === 'logarithms') {
    const base = randomLogBase();
    const expression = logarithmTex(base, 'x^2+1');
    const derivative = base === 'e'
      ? '\\frac{2x}{x^2+1}'
      : `\\frac{2x}{(x^2+1)\\ln(${base})}`;
    return { expression, derivative };
  }
  return { expression: '\\arctan(2x)', derivative: '\\frac{2}{1+4x^2}' };
}

function getCompositeOuter(category) {
  if (category === 'polynomials') {
    return {
      functionOf: (value) => `\\left(${value}\\right)^3`,
      derivativeOf: (value) => `3\\left(${value}\\right)^2`
    };
  }
  if (category === 'fractional') {
    return {
      functionOf: (value) => `\\left(${value}\\right)^{5/3}`,
      derivativeOf: (value) => `\\frac{5}{3}\\left(${value}\\right)^{2/3}`
    };
  }
  if (category === 'exponentials') {
    return {
      functionOf: (value) => `e^{${value}}`,
      derivativeOf: (value) => `e^{${value}}`
    };
  }
  if (category === 'quotients') {
    return {
      functionOf: (value) => `\\ln\\left|${value}\\right|`,
      derivativeOf: (value) => `\\frac{1}{${value}}`
    };
  }
  if (category === 'logarithms') {
    const base = randomLogBase();
    return {
      functionOf: (value) => logarithmTex(base, value, true),
      derivativeOf: (value) => base === 'e'
        ? `\\frac{1}{${value}}`
        : `\\frac{1}{(${value})\\ln(${base})}`
    };
  }
  if (category === 'trig') {
    const useSine = Math.random() < 0.5;
    return useSine
      ? {
        functionOf: (value) => `\\sin\\left(${value}\\right)`,
        derivativeOf: (value) => `\\cos\\left(${value}\\right)`
      }
      : {
        functionOf: (value) => `\\cos\\left(${value}\\right)`,
        derivativeOf: (value) => `-\\sin\\left(${value}\\right)`
      };
  }
  return {
    functionOf: (value) => `\\arctan\\left(${value}\\right)`,
    derivativeOf: (value) => `\\frac{1}{1+\\left(${value}\\right)^2}`
  };
}

function generateCompositeProblem(outerCategory, innerCategory, mode) {
  const outer = getCompositeOuter(outerCategory);
  const inner = getCompositeInner(innerCategory);
  const compositeFunction = outer.functionOf(inner.expression);
  const compositeOuterDerivative = outer.derivativeOf(inner.expression);
  const outerFunctionOfU = outer.functionOf('u');
  const outerDerivativeOfU = outer.derivativeOf('u');

  if (mode === 'derivative') {
    return {
      question: `Differentiate \\(f(x) = ${compositeFunction}\\).`,
      steps: [
        `Identify the outer function \\(F(u)=${outerFunctionOfU}\\) and inner function \\(g(x)=${inner.expression}\\).`,
        'Apply the chain rule: differentiate the outer function, then multiply by the derivative of the inner function.',
        `\\(f'(x) = \\left(${compositeOuterDerivative}\\right)\\left(${inner.derivative}\\right)\\)`
      ]
    };
  }

  const integrand = `\\left(${compositeOuterDerivative}\\right)\\left(${inner.derivative}\\right)`;
  const steps = [
    `Let \\(u=g(x)=${inner.expression}\\), so \\(du=(${inner.derivative})\\,dx\\).`,
    `Then \\(\\int F'(u)\\,du=\\int ${outerDerivativeOfU}\\,du=${outerFunctionOfU}+C\\).`,
    `Substitute back: \\(\\int ${integrand}\\,dx=${compositeFunction}+C\\).`
  ];
  if (outerCategory === 'quotients' || outerCategory === 'logarithms') {
    steps.unshift('The logarithmic antiderivative is valid on intervals where the inner function is nonzero.');
  }
  return {
    question: `Evaluate \\(\\int ${integrand}\\,dx\\).`,
    steps
  };
}

function generatePracticeProblem() {
  const selectedCategories = generatorCategoryCheckboxes
    .filter(({ checkbox }) => checkbox.checked())
    .map(({ id }) => id);
  if (selectedCategories.length === 0) {
    generatorProblemElement.html('Select at least one topic to generate a problem.');
    generatorSolutionButton.elt.disabled = true;
    generatorSolutionElement.hide();
    return;
  }

  const mode = generatorModeSelect.value();
  if (Math.random() < 0.65) {
    const outerCategory = chooseRandom(selectedCategories);
    const availableInnerCategories = selectedCategories.filter((category) => category !== outerCategory);
    const innerCategory = availableInnerCategories.length
      ? chooseRandom(availableInnerCategories)
      : outerCategory;
    currentGeneratedProblem = generateCompositeProblem(outerCategory, innerCategory, mode);
  } else {
    const category = chooseRandom(selectedCategories);
    currentGeneratedProblem = generateProblemForCategory(category, mode);
  }
  generatorProblemElement.html(currentGeneratedProblem.question);
  generatorSolutionElement.html(`<ol>${currentGeneratedProblem.steps.map((step) => `<li>${step}</li>`).join('')}</ol>`);
  generatorSolutionElement.hide();
  generatorSolutionButton.html('Show solution steps');
  generatorSolutionButton.elt.disabled = false;
  generatorSolutionVisible = false;
  typesetGeneratedMath([generatorProblemElement.elt]);
}

function toggleGeneratedSolution() {
  if (!currentGeneratedProblem) return;
  generatorSolutionVisible = !generatorSolutionVisible;
  if (generatorSolutionVisible) {
    generatorSolutionElement.show();
    generatorSolutionButton.html('Hide solution steps');
    typesetGeneratedMath([generatorSolutionElement.elt]);
  } else {
    generatorSolutionElement.hide();
    generatorSolutionButton.html('Show solution steps');
  }
}

function typesetGeneratedMath(elements) {
  window.MathJax?.typesetClear?.(elements);
  window.MathJax?.typesetPromise?.(elements)?.catch(console.error);
}

function formatTex(tex) {
  return `\\(${tex}\\)`;
}

function formatMath(node) {
  return formatTex(node.toTex());
}

function getEvaluationPoint() {
  const input = Inputscope.value().trim();
  return input ? math.evaluate(input) : 0;
}

function updateOutput(content) {
  const outputElement = outputText.elt;
  window.MathJax?.typesetClear?.([outputElement]);
  outputElement.textContent = content;
  window.MathJax?.typesetPromise?.([outputElement])?.catch(console.error);
}

function formatCalculatedNumber(value) {
  if (Math.abs(value) < 1e-12) return '0';
  return String(Number(value.toPrecision(10)));
}

function getGraphLayout() {
  const pageHeight = windowHeight;
  const graphmiddle = Math.min(pageHeight / 3, Math.max(0, (pageHeight - graphTopOffset - 15) / 2));
  return { graphmiddle, centerY: graphTopOffset + graphmiddle };
}

function evaluate() {
  let compiledfunction = math.compile(Inputgraph.value());
  let functionExpression = math.parse(Inputgraph.value());
  let scope = { x: getEvaluationPoint() };
  console.log("Evaluating expression...", compiledfunction);
  let result = compiledfunction.evaluate(scope);
  let derivative = math.derivative(Inputgraph.value(), 'x');
  let derivativeResult = derivative.evaluate(scope);
  updateOutput(`f(x) = ${formatMath(functionExpression)}\nf(${scope.x}) = ${result}\nf'(x) = ${formatMath(derivative)}\nf'(${scope.x}) = ${derivativeResult}`);
  console.log(result, derivative.toString(), derivativeResult);
}

function displaygraph() {
  console.log("Displaying graph...");
  const page_height = windowHeight;
  const graphLayout = getGraphLayout();
  background("lightgrey");
  push();
  resetMatrix();
  translate(page_height / 2.5, graphLayout.centerY);
  drawaxis();
  textStyle(NORMAL);
textSize(15);
fill('black');
push();
resetMatrix();
pop();

  const graphmiddle = graphLayout.graphmiddle;
  const xMin = -graphmiddle / PIXELS_PER_UNIT;
  const xMax = graphmiddle / PIXELS_PER_UNIT;
  const xStep = 1 / PIXELS_PER_UNIT;
  const compiledFunction = math.compile(Inputgraph.value());
drawingContext.save();
drawingContext.beginPath();
drawingContext.rect(-graphmiddle, -graphmiddle, graphmiddle * 2, graphmiddle * 2);
drawingContext.clip();
  if (areaUnderCurveVisible) {
    noStroke();
    fill(50, 135, 125, 100);
    const bounds = getDefiniteBounds();
    const areaStart = Math.max(bounds.lower + graphShift, xMin);
    const areaEnd = Math.min(bounds.upper + graphShift, xMax);
    for (let x = areaStart; x < areaEnd;) {
      const nextX = Math.min(x + xStep, areaEnd);
      const y = compiledFunction.evaluate({ x: x - graphShift }) + graphVerticalShift;
      const nextY = compiledFunction.evaluate({ x: nextX - graphShift }) + graphVerticalShift;
      beginShape();
      vertex(x * PIXELS_PER_UNIT, 0);
      vertex(x * PIXELS_PER_UNIT, -y * PIXELS_PER_UNIT);
      vertex(nextX * PIXELS_PER_UNIT, -nextY * PIXELS_PER_UNIT);
      vertex(nextX * PIXELS_PER_UNIT, 0);
      endShape(CLOSE);
      x = nextX;
    }
  }
  beginShape();
  noFill()
  stroke(50, 135, 125)
  strokeWeight(4)
  for (let x = xMin; x <= xMax; x += xStep) {
    let gy = compiledFunction.evaluate({ x: x - graphShift }) + graphVerticalShift;
    let mEq = createVector(x, -gy);
    mEq.mult(PIXELS_PER_UNIT)
    vertex(mEq.x, mEq.y)
  }
  endShape();
  drawingContext.restore();
  if (tangentVisible) {
    drawTangent(graphmiddle);
  }
  pop();
}

function tangent() {
  console.log("Displaying tangent line...");
  tangentVisible = true;
  displaygraph();
}

function DrawUnderCurve() {
  try {
    getDefiniteBounds();
  } catch (error) {
    updateOutput(`Could not shade the area: ${error.message}`);
    return;
  }
  areaUnderCurveVisible = true;
  displaygraph();
}

function getDefiniteBounds() {
  const lower = Number(math.evaluate(lowerBoundInput.value().trim()));
  const upper = Number(math.evaluate(upperBoundInput.value().trim()));
  if (!Number.isFinite(lower) || !Number.isFinite(upper)) {
    throw new Error('Enter finite numeric bounds.');
  }
  return { lower: Math.min(lower, upper), upper: Math.max(lower, upper) };
}

function drawTangent(graphmiddle) {
  const xMin = -graphmiddle / PIXELS_PER_UNIT;
  const xMax = graphmiddle / PIXELS_PER_UNIT;
  const xStep = 1 / PIXELS_PER_UNIT;
  const scope = { x: getEvaluationPoint() }
  const slope = math.derivative(Inputgraph.value(), 'x').evaluate(scope);
  const functionValue = math.compile(Inputgraph.value()).evaluate(scope) + graphVerticalShift;
  const tangentX = scope.x + graphShift;
  const tangentLine = (x) => slope * (x - tangentX) + functionValue;
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(-graphmiddle, -graphmiddle, graphmiddle * 2, graphmiddle * 2);
  drawingContext.clip();
  beginShape();
  noFill()
  stroke('red')
  strokeWeight(3)
  for (let x = xMin; x <= xMax; x += xStep) {
    let gy = tangentLine(x);
    let mEq = createVector(x, -gy);
    mEq.mult(PIXELS_PER_UNIT)
    vertex(mEq.x, mEq.y)
  }
  endShape();
  drawingContext.restore();
}

function drawaxis() {
  const page_height = windowHeight;
  const graphLayout = getGraphLayout();
  const graphmiddle = graphLayout.graphmiddle;
  const gridSpacing = PIXELS_PER_UNIT * UNITS_PER_GRID_LINE;
  const gridLinesPerSide = Math.floor(graphmiddle / gridSpacing);
  stroke('darkgray')
  strokeWeight(1)
  for (let index = -gridLinesPerSide; index <= gridLinesPerSide; index++) {
    if (index === 0) continue;
    const position = index * gridSpacing;
    line(position, -graphmiddle, position, graphmiddle);
    line(-graphmiddle, position, graphmiddle, position);
  }
stroke('black')
strokeWeight(3)
line(0, -graphmiddle, 0, graphmiddle);
stroke('black')
strokeWeight(3)
line(-graphmiddle, 0, graphmiddle, 0);
push();
noStroke();
fill('black');
textSize(12);
for (let index = -gridLinesPerSide; index <= gridLinesPerSide; index++) {
  if (index === 0) continue;
  const position = index * gridSpacing;
  const coordinate = index * UNITS_PER_GRID_LINE;
  textAlign(CENTER, TOP);
  text(String(Number((coordinate - graphShift).toPrecision(6))), position, 5);
  textAlign(RIGHT, CENTER);
  text(String(Number((-coordinate - graphVerticalShift).toPrecision(6))), -6, position);
}
pop();
noFill();
stroke('black');
strokeWeight(2);
rect(-graphmiddle, -graphmiddle, graphmiddle * 2, graphmiddle * 2);
noStroke();
const graphLeft = page_height / 2.5 + graphmiddle;
const graphControlsWidth = 210;
if (!graphSidePanel) {
  graphSidePanel = createDiv().class('graph-side-panel');
}
graphSidePanel.position(graphLeft + graphControlsWidth, canvasTop + 15);
graphSidePanel.size(Math.max(0, windowWidth - graphLeft - graphControlsWidth), Math.max(0, page_height - 30));
// Create zoom buttons once; drawaxis is called again when the graph redraws.
let graphControls;
if (!zoomInButton) {
  graphControls = createDiv().class('graph-controls');
  graphControls.position(graphLeft, graphTopOffset + canvasTop);

  evaluateButton = createButton('Evaluate and graph').parent(graphControls);
  evaluateButton.class('evaluate-graph-button');

  zoomInButton = createButton('zoom in').parent(graphControls);
  zoomInButton.mousePressed(zoomIn);

  zoomOutButton = createButton('zoom out').parent(graphControls);
  zoomOutButton.mousePressed(zoomOut);

  shiftLeftButton = createButton(`shift left ${UNITS_PER_GRID_LINE}`).parent(graphControls);
  shiftLeftButton.mousePressed(() => shiftGraph(-UNITS_PER_GRID_LINE));

  shiftRightButton = createButton(`shift right ${UNITS_PER_GRID_LINE}`).parent(graphControls);
  shiftRightButton.mousePressed(() => shiftGraph(UNITS_PER_GRID_LINE));

  shiftUpButton = createButton(`shift up ${UNITS_PER_GRID_LINE}`).parent(graphControls);
  shiftUpButton.mousePressed(() => shiftGraphVertical(UNITS_PER_GRID_LINE));

  shiftDownButton = createButton(`shift down ${UNITS_PER_GRID_LINE}`).parent(graphControls);
  shiftDownButton.mousePressed(() => shiftGraphVertical(-UNITS_PER_GRID_LINE));

  tangentButton = createButton('Tangent').parent(graphControls);
  areaButton = createButton('Area under curve').parent(graphControls);
} else {
  shiftLeftButton.html(`shift left ${UNITS_PER_GRID_LINE}`);
  shiftRightButton.html(`shift right ${UNITS_PER_GRID_LINE}`);
  shiftUpButton.html(`shift up ${UNITS_PER_GRID_LINE}`);
  shiftDownButton.html(`shift down ${UNITS_PER_GRID_LINE}`);
}
function zoomIn() {
  PIXELS_PER_UNIT *= 2;
  UNITS_PER_GRID_LINE /= 2;
  displaygraph();
}
function zoomOut() {
  PIXELS_PER_UNIT /= 2;
  UNITS_PER_GRID_LINE *= 2;
  displaygraph();
}

function shiftGraph(amount) {
  graphShift += amount;
  displaygraph();
}

function shiftGraphVertical(amount) {
  graphVerticalShift += amount;
  displaygraph();
}

}

function stepbystep() {
  const expression = Inputgraph.value().replace(/\bln\s*\(/g, 'log(');
  const xInput = Inputscope.value().trim();
  const steps = [];

  try {
    const parsedFunction = math.parse(expression);
    const derivativeExpression = deriveWithSteps(parsedFunction, steps);

    if (xInput) {
      const scope = { x: math.evaluate(xInput) };
      const functionValue = math.evaluate(expression, scope);
      const derivativeValue = derivativeExpression.evaluate(scope);
      derivativeStepsHeader = `f(x) = ${formatMath(parsedFunction)}\nf(${scope.x}) = ${functionValue}\nf'(x) = ${formatMath(derivativeExpression)}\nf'(${scope.x}) = ${derivativeValue}`;
    } else {
      derivativeStepsHeader = `f(x) = ${formatMath(parsedFunction)}\nf'(x) = ${formatMath(derivativeExpression)}\nEnter an x-value to evaluate the derivative at a point.`;
    }

    derivativeSteps = steps;
    currentStepsTitle = 'Derivative';
    currentDerivativeStep = -1;
    previousStepButton.show();
    nextStepButton.show();
    renderDerivativeStep();
  } catch (error) {
    clearDerivativeSteps();
    updateOutput(`Could not show derivative steps: ${error.message}`);
  }
}

function renderDerivativeStep() {
  const stepCount = derivativeSteps.length;
  const visibleSteps = derivativeSteps
    .slice(0, currentDerivativeStep + 1)
    .map((step, index) => `${index + 1}. ${step}`)
    .join('\n');
  const stepText = currentDerivativeStep < 0
    ? `${currentStepsTitle} steps (0 of ${stepCount})\nPress Next step to begin.`
    : `${currentStepsTitle} steps (${currentDerivativeStep + 1} of ${stepCount})\n${visibleSteps}`;

  updateOutput(`${derivativeStepsHeader}\n\n${stepText}`);
  previousStepButton.elt.disabled = currentDerivativeStep <= 0;
  nextStepButton.elt.disabled = currentDerivativeStep >= stepCount - 1;
}

function clearDerivativeSteps() {
  derivativeSteps = [];
  derivativeStepsHeader = '';
  currentDerivativeStep = -1;
  if (previousStepButton && nextStepButton) {
    previousStepButton.hide();
    nextStepButton.hide();
    previousStepButton.elt.disabled = true;
    nextStepButton.elt.disabled = true;
  }
}

function integralStepByStep() {
  const expression = Inputgraph.value().replace(/\bln\s*\(/g, 'log(');
  const steps = [];

  try {
    const parsedFunction = math.parse(expression);
    const antiderivative = integrateWithSteps(parsedFunction, steps, 'x');
    derivativeSteps = steps;
    derivativeStepsHeader = `${formatTex(`\\int ${parsedFunction.toTex()} \\, dx = ${antiderivative.toTex()} + C`)}`;
    currentStepsTitle = 'Integral';
    currentDerivativeStep = -1;
    previousStepButton.show();
    nextStepButton.show();
    renderDerivativeStep();
  } catch (error) {
    clearDerivativeSteps();
    updateOutput(`Could not show integral steps: ${error.message}`);
  }
}

function definiteIntegralStepByStep() {
  const expression = Inputgraph.value().replace(/\bln\s*\(/g, 'log(');
  const lowerInput = lowerBoundInput.value().trim();
  const upperInput = upperBoundInput.value().trim();
  const steps = [];

  try {
    if (!lowerInput || !upperInput) throw new Error('Enter both a lower and upper bound.');
    const lowerBound = Number(math.evaluate(lowerInput));
    const upperBound = Number(math.evaluate(upperInput));
    if (!Number.isFinite(lowerBound) || !Number.isFinite(upperBound)) {
      throw new Error('Bounds must evaluate to finite real numbers.');
    }

    const parsedFunction = math.parse(expression);
    const antiderivative = integrateWithSteps(parsedFunction, steps, 'x');
    const lowerValue = Number(antiderivative.evaluate({ x: lowerBound }));
    const upperValue = Number(antiderivative.evaluate({ x: upperBound }));
    if (!Number.isFinite(lowerValue) || !Number.isFinite(upperValue)) {
      throw new Error('The antiderivative is not finite at both bounds.');
    }

    const lowerNode = math.parse(lowerInput);
    const upperNode = math.parse(upperInput);
    const lowerAntiderivative = math.simplify(replaceExpression(antiderivative, new math.SymbolNode('x'), lowerNode.clone()));
    const upperAntiderivative = math.simplify(replaceExpression(antiderivative, new math.SymbolNode('x'), upperNode.clone()));
    const definiteValue = upperValue - lowerValue;
    const displayedLowerValue = formatCalculatedNumber(lowerValue);
    const displayedUpperValue = formatCalculatedNumber(upperValue);
    const displayedValue = formatCalculatedNumber(definiteValue);

    steps.push(`By the Fundamental Theorem of Calculus, evaluate F(x) at the bounds.`);
    steps.push(`F(${upperInput}) = ${formatMath(upperAntiderivative)} = ${displayedUpperValue}.`);
    steps.push(`F(${lowerInput}) = ${formatMath(lowerAntiderivative)} = ${displayedLowerValue}.`);
    steps.push(`Subtract: F(${upperInput}) - F(${lowerInput}) = ${displayedUpperValue} - (${displayedLowerValue}) = ${displayedValue}.`);

    derivativeSteps = steps;
    derivativeStepsHeader = `${formatTex(`\\int_{${lowerNode.toTex()}}^{${upperNode.toTex()}} ${parsedFunction.toTex()} \\, dx = ${upperAntiderivative.toTex()} - ${lowerAntiderivative.toTex()} = ${displayedValue}`)}\nF(x) = ${formatMath(antiderivative)}`;
    currentStepsTitle = 'Definite integral';
    currentDerivativeStep = -1;
    previousStepButton.show();
    nextStepButton.show();
    renderDerivativeStep();
  } catch (error) {
    clearDerivativeSteps();
    updateOutput(`Could not show definite integral steps: ${error.message}`);
  }
}

function integralOperator(op, fn, args) {
  return new math.OperatorNode(op, fn, args);
}

function integralMultiply(left, right) {
  return integralOperator('*', 'multiply', [left, right]);
}

function integralDivide(left, right) {
  return integralOperator('/', 'divide', [left, right]);
}

function integralPower(base, exponent) {
  return integralOperator('^', 'pow', [base, exponent]);
}

function integralFunction(name, argument) {
  return new math.FunctionNode(new math.SymbolNode(name), [argument]);
}

function isIndependentOf(node, variable) {
  let dependsOnVariable = false;
  node.traverse((child) => {
    if (child.isSymbolNode && child.name === variable) dependsOnVariable = true;
  });
  return !dependsOnVariable;
}

function unwrapParentheses(node) {
  while (node.isParenthesisNode) node = node.content;
  return node;
}

function independentNumericValue(node, variable) {
  if (!isIndependentOf(node, variable)) return null;
  try {
    const value = math.evaluate(node.toString());
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  } catch (error) {
    return null;
  }
}

function integerGcd(left, right) {
  left = Math.abs(left);
  right = Math.abs(right);
  while (right !== 0) {
    [left, right] = [right, left % right];
  }
  return left || 1;
}

function rationalValue(node, variable) {
  node = unwrapParentheses(node);
  if (node.isConstantNode && Number.isInteger(Number(node.value))) {
    return { numerator: Number(node.value), denominator: 1 };
  }
  if (node.isOperatorNode && node.op === '-' && node.args.length === 1) {
    const value = rationalValue(node.args[0], variable);
    return value ? { numerator: -value.numerator, denominator: value.denominator } : null;
  }
  if (node.isOperatorNode && node.op === '/' && node.args.length === 2) {
    const numerator = rationalValue(node.args[0], variable);
    const denominator = rationalValue(node.args[1], variable);
    if (!numerator || !denominator || denominator.numerator === 0) return null;
    return {
      numerator: numerator.numerator * denominator.denominator,
      denominator: numerator.denominator * denominator.numerator
    };
  }
  const numericValue = independentNumericValue(node, variable);
  return numericValue !== null ? { numerator: numericValue, denominator: 1 } : null;
}

function rationalNode(numerator, denominator) {
  if (denominator < 0) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const divisor = integerGcd(numerator, denominator);
  numerator /= divisor;
  denominator /= divisor;
  return denominator === 1
    ? math.parse(String(numerator))
    : integralDivide(math.parse(String(numerator)), math.parse(String(denominator)));
}

function exponentShiftNode(exponentNode, exponentValue, shift, variable) {
  const rational = rationalValue(exponentNode, variable);
  if (rational && Number.isInteger(rational.numerator) && Number.isInteger(rational.denominator)) {
    return rationalNode(rational.numerator + shift * rational.denominator, rational.denominator);
  }
  return math.parse(String(exponentValue + shift));
}

function exponentPlusOneNode(exponentNode, exponentValue, variable) {
  return exponentShiftNode(exponentNode, exponentValue, 1, variable);
}

function isVariableSquare(node, variable) {
  node = unwrapParentheses(node);
  return node.isOperatorNode && node.op === '^' &&
    node.args[0].isSymbolNode && node.args[0].name === variable &&
    node.args[1].isConstantNode && Number(node.args[1].value) === 2;
}

function getSquareAndConstant(node, variable, op) {
  node = unwrapParentheses(node);
  if (!node.isOperatorNode || node.op !== op || node.args.length !== 2) return null;
  const [left, right] = node.args;
  if (op === '+' && isVariableSquare(left, variable)) {
    const constant = independentNumericValue(right, variable);
    if (constant !== null) return { constant, squareFirst: true };
  }
  if (op === '+' && isVariableSquare(right, variable)) {
    const constant = independentNumericValue(left, variable);
    if (constant !== null) return { constant, squareFirst: false };
  }
  if (op === '-' && isIndependentOf(left, variable) && isVariableSquare(right, variable)) {
    const constant = independentNumericValue(left, variable);
    if (constant !== null) return { constant, squareFirst: false };
  }
  return null;
}

function trimPolynomial(coefficients) {
  while (coefficients.length > 1 && Math.abs(coefficients[coefficients.length - 1]) < 1e-12) {
    coefficients.pop();
  }
  return coefficients;
}

function polynomialCoefficients(node, variable) {
  node = unwrapParentheses(node);
  if (node.isSymbolNode && node.name === variable) return [0, 1];

  const constant = independentNumericValue(node, variable);
  if (constant !== null) return [constant];

  if (!node.isOperatorNode) return null;
  if (node.op === '-' && node.args.length === 1) {
    const coefficients = polynomialCoefficients(node.args[0], variable);
    return coefficients ? coefficients.map((coefficient) => -coefficient) : null;
  }
  if (node.op === '^' && node.args[1].isConstantNode) {
    const exponent = Number(node.args[1].value);
    const base = polynomialCoefficients(node.args[0], variable);
    if (!base || !Number.isInteger(exponent) || exponent < 0) return null;
    let result = [1];
    for (let count = 0; count < exponent; count++) {
      const product = Array(result.length + base.length - 1).fill(0);
      result.forEach((left, leftIndex) => base.forEach((right, rightIndex) => {
        product[leftIndex + rightIndex] += left * right;
      }));
      result = product;
    }
    return trimPolynomial(result);
  }
  if (node.args.length !== 2 || !['+', '-', '*'].includes(node.op)) return null;

  const left = polynomialCoefficients(node.args[0], variable);
  const right = polynomialCoefficients(node.args[1], variable);
  if (!left || !right) return null;
  if (node.op === '*') {
    const product = Array(left.length + right.length - 1).fill(0);
    left.forEach((leftCoefficient, leftIndex) => right.forEach((rightCoefficient, rightIndex) => {
      product[leftIndex + rightIndex] += leftCoefficient * rightCoefficient;
    }));
    return trimPolynomial(product);
  }

  const length = Math.max(left.length, right.length);
  const sign = node.op === '+' ? 1 : -1;
  return trimPolynomial(Array.from({ length }, (_, index) =>
    (left[index] || 0) + sign * (right[index] || 0)
  ));
}

function polynomialNode(coefficients, variable) {
  const terms = [];
  coefficients.forEach((coefficient, exponent) => {
    if (Math.abs(coefficient) < 1e-12) return;
    const term = exponent === 0
      ? math.parse(String(coefficient))
      : exponent === 1
        ? new math.SymbolNode(variable)
        : integralPower(new math.SymbolNode(variable), math.parse(String(exponent)));
    terms.push(exponent === 0 || coefficient === 1
      ? term
      : coefficient === -1 && exponent > 0
        ? integralOperator('-', 'unaryMinus', [term])
        : integralMultiply(math.parse(String(coefficient)), term));
  });
  if (!terms.length) return math.parse('0');
  return terms.slice(1).reduce((sum, term) => {
    if (term.isOperatorNode && term.fn === 'unaryMinus') {
      return integralOperator('-', 'subtract', [sum, term.args[0]]);
    }
    return integralOperator('+', 'add', [sum, term]);
  }, terms[0]);
}

function dividePolynomials(numerator, denominator, variable) {
  const dividend = polynomialCoefficients(numerator, variable);
  const divisor = polynomialCoefficients(denominator, variable);
  if (!dividend || !divisor || (divisor.length === 1 && divisor[0] === 0)) return null;
  if (dividend.length < divisor.length) return null;

  const remainder = dividend.slice();
  const quotient = Array(Math.max(1, dividend.length - divisor.length + 1)).fill(0);
  const divisorDegree = divisor.length - 1;
  const divisorLead = divisor[divisorDegree];
  while (remainder.length >= divisor.length &&
      !(remainder.length === 1 && Math.abs(remainder[0]) < 1e-12)) {
    const degree = remainder.length - divisor.length;
    const factor = remainder[remainder.length - 1] / divisorLead;
    quotient[degree] += factor;
    divisor.forEach((coefficient, index) => {
      remainder[degree + index] -= factor * coefficient;
    });
    trimPolynomial(remainder);
  }

  const quotientNode = polynomialNode(trimPolynomial(quotient), variable);
  if (remainder.every((coefficient) => Math.abs(coefficient) < 1e-12)) {
    return quotientNode;
  }
  const remainderNode = polynomialNode(remainder, variable);
  const properRemainder = integralDivide(remainderNode, denominator.clone());
  return quotientNode.toString() === '0'
    ? properRemainder
    : integralOperator('+', 'add', [quotientNode, properRemainder]);
}

function integrateInverseTrigDerivative(node, variable) {
  node = unwrapParentheses(node);
  if (!node.isOperatorNode || node.op !== '/' || node.args.length !== 2) return null;
  const numerator = node.args[0];
  const numeratorValue = independentNumericValue(numerator, variable);
  if (numeratorValue === null) return null;

  const denominator = unwrapParentheses(node.args[1]);
  const variableNode = new math.SymbolNode(variable);
  const sumParts = getSquareAndConstant(denominator, variable, '+');
  if (sumParts && sumParts.constant > 0) {
    const scale = Math.sqrt(sumParts.constant);
    const scaledArgument = integralDivide(variableNode, math.parse(String(scale)));
    const result = integralMultiply(
      math.parse(String(numeratorValue / scale)),
      integralFunction('atan', scaledArgument)
    );
    return { result: math.simplify(result), rule: `inverse tangent form: ∫ ${formatMath(node)} d${variable} = ${numeratorValue / scale} arctan(${variable}/${scale}) + C` };
  }

  if (denominator.isFunctionNode && denominator.fn.name === 'sqrt' && denominator.args.length === 1) {
    const radicandParts = getSquareAndConstant(denominator.args[0], variable, '-');
    if (radicandParts && radicandParts.constant > 0) {
      const scale = Math.sqrt(radicandParts.constant);
      const scaledArgument = integralDivide(variableNode, math.parse(String(scale)));
      const result = integralMultiply(
        math.parse(String(numeratorValue)),
        integralFunction('asin', scaledArgument)
      );
      return { result: math.simplify(result), rule: `inverse sine form: ∫ ${formatMath(node)} d${variable} = ${numeratorValue} arcsin(${variable}/${scale}) + C` };
    }
  }

  if (denominator.isOperatorNode && denominator.op === '*' && denominator.args.length === 2) {
    const factors = denominator.args.map(unwrapParentheses);
    const absoluteVariable = factors.find((factor) =>
      factor.isFunctionNode && factor.fn.name === 'abs' && factor.args.length === 1 &&
      factor.args[0].isSymbolNode && factor.args[0].name === variable
    );
    const squareRoot = factors.find((factor) =>
      factor.isFunctionNode && factor.fn.name === 'sqrt' && factor.args.length === 1
    );
    if (absoluteVariable && squareRoot) {
      const radicand = unwrapParentheses(squareRoot.args[0]);
      if (radicand.isOperatorNode && radicand.op === '-' &&
          isVariableSquare(radicand.args[0], variable)) {
        const squaredScale = independentNumericValue(radicand.args[1], variable);
        if (squaredScale !== null && squaredScale > 0) {
          const scale = Math.sqrt(squaredScale);
          const scaledArgument = integralDivide(variableNode, math.parse(String(scale)));
          const result = integralMultiply(
            math.parse(String(numeratorValue / scale)),
            integralFunction('asec', scaledArgument)
          );
          return { result: math.simplify(result), rule: `inverse secant form: ∫ ${formatMath(node)} d${variable} = ${numeratorValue / scale} arcsec(${variable}/${scale}) + C` };
        }
      }
    }
  }

  return null;
}

function getLinearCoefficients(node, variable) {
  node = unwrapParentheses(node);
  if (node.isSymbolNode && node.name === variable) return { slope: 1, intercept: 0 };

  if (node.isOperatorNode && node.op === '*' && node.args.length === 2) {
    const [left, right] = node.args;
    if (left.isSymbolNode && left.name === variable) {
      const coefficient = independentNumericValue(right, variable);
      if (coefficient !== null) return { slope: coefficient, intercept: 0 };
    }
    if (right.isSymbolNode && right.name === variable) {
      const coefficient = independentNumericValue(left, variable);
      if (coefficient !== null) return { slope: coefficient, intercept: 0 };
    }
  }

  if (node.isOperatorNode && (node.op === '+' || node.op === '-') && node.args.length === 2) {
    const [left, right] = node.args;
    const leftLinear = getLinearCoefficients(left, variable);
    const rightLinear = getLinearCoefficients(right, variable);
    if (!leftLinear || !rightLinear) return null;
    const sign = node.op === '+' ? 1 : -1;
    return {
      slope: leftLinear.slope + sign * rightLinear.slope,
      intercept: leftLinear.intercept + sign * rightLinear.intercept
    };
  }

  const constant = independentNumericValue(node, variable);
  return constant === null ? null : { slope: 0, intercept: constant };
}

function getExponentialTerm(node, variable) {
  node = unwrapParentheses(node);
  let coefficient = 1;

  if (node.isOperatorNode && node.op === '*' && node.args.length === 2) {
    const [left, right] = node.args;
    const leftValue = independentNumericValue(left, variable);
    const rightValue = independentNumericValue(right, variable);
    if (leftValue !== null) {
      coefficient = leftValue;
      node = unwrapParentheses(right);
    } else if (rightValue !== null) {
      coefficient = rightValue;
      node = unwrapParentheses(left);
    }
  }

  let exponent;
  if (node.isOperatorNode && node.op === '^' && node.args[0].isSymbolNode && node.args[0].name === 'e') {
    exponent = node.args[1];
  } else if (node.isFunctionNode && node.fn.name === 'exp' && node.args.length === 1) {
    exponent = node.args[0];
  } else {
    return null;
  }

  const linearExponent = getLinearCoefficients(exponent, variable);
  if (!linearExponent || linearExponent.slope === 0 || linearExponent.intercept !== 0) return null;
  return { coefficient, rate: linearExponent.slope };
}

function getExponentialDenominatorForm(node, variable) {
  node = unwrapParentheses(node);
  if (!node.isOperatorNode || (node.op !== '+' && node.op !== '-') || node.args.length !== 2) return null;

  const [left, right] = node.args;
  const leftExponential = getExponentialTerm(left, variable);
  const rightExponential = getExponentialTerm(right, variable);
  if (leftExponential) {
    const rightConstant = independentNumericValue(right, variable);
    if (rightConstant !== null) {
      return {
        exponentialCoefficient: leftExponential.coefficient,
        rate: leftExponential.rate,
        constant: (node.op === '+' ? 1 : -1) * rightConstant
      };
    }
  }
  if (rightExponential) {
    const leftConstant = independentNumericValue(left, variable);
    if (leftConstant !== null) {
      return {
        exponentialCoefficient: (node.op === '+' ? 1 : -1) * rightExponential.coefficient,
        rate: rightExponential.rate,
        constant: leftConstant
      };
    }
  }
  return null;
}

function integrateExponentialReciprocal(node, steps, variable) {
  node = unwrapParentheses(node);
  if (!node.isOperatorNode || node.op !== '/' || node.args.length !== 2) return null;

  const numerator = independentNumericValue(node.args[0], variable);
  const form = getExponentialDenominatorForm(node.args[1], variable);
  if (numerator === null || !form || form.exponentialCoefficient === 0 || form.constant === 0) return null;

  const variableNode = new math.SymbolNode(variable);
  const oppositeRate = -form.rate;
  const exponentText = oppositeRate === 1
    ? variable
    : oppositeRate === -1
      ? `-${variable}`
      : `${oppositeRate}${variable}`;
  const negativeExponent = integralOperator('-', 'unaryMinus', [
    form.rate === 1
      ? variableNode.clone()
      : integralMultiply(math.parse(String(form.rate)), variableNode.clone())
  ]);
  const reciprocalExponential = integralPower(new math.SymbolNode('e'), negativeExponent);
  const rewrittenNumerator = integralMultiply(math.parse(String(numerator)), reciprocalExponential.clone());
  const rewrittenDenominator = integralOperator('+', 'add', [
    math.parse(String(form.exponentialCoefficient)),
    integralMultiply(math.parse(String(form.constant)), reciprocalExponential.clone())
  ]);
  const rewrittenIntegrand = integralDivide(rewrittenNumerator, rewrittenDenominator.clone());
  const u = rewrittenDenominator;
  const du = math.simplify(math.derivative(u, variable));
  const primitiveCoefficient = -numerator / (form.rate * form.constant);
  const exactCoefficient = integralDivide(
    math.parse(String(-numerator)),
    math.parse(String(form.rate * form.constant))
  );
  const primitive = math.simplify(integralMultiply(
    math.parse(String(primitiveCoefficient)),
    integralFunction('log', integralFunction('abs', u.clone()))
  ));

  steps.push(`Multiply the numerator and denominator by e^(${exponentText}): ${formatMath(node)} = ${formatMath(rewrittenIntegrand)}.`);
  steps.push(`Let u = ${formatMath(u)}, so du = ${formatMath(du)} d${variable}.`);
  steps.push(`The numerator contributes ${formatMath(rewrittenNumerator)} d${variable} = ${formatMath(exactCoefficient)} du; integrate as ${formatMath(primitive)} + C.`);
  return primitive;
}

function integrateElementary(node, variable) {
  if (node.isParenthesisNode) return integrateElementary(node.content, variable);

  if (isIndependentOf(node, variable)) {
    return integralMultiply(node, new math.SymbolNode(variable));
  }

  if (node.isSymbolNode && node.name === variable) {
    return integralDivide(integralPower(node, math.parse('2')), math.parse('2'));
  }

  const inverseTrigIntegral = integrateInverseTrigDerivative(node, variable);
  if (inverseTrigIntegral) return inverseTrigIntegral.result;

  if (node.isOperatorNode && node.op === '^' && node.args[0].isSymbolNode &&
      node.args[0].name === variable) {
    const exponent = independentNumericValue(node.args[1], variable);
    if (exponent === null) return null;
    if (exponent === -1) return integralFunction('log', integralFunction('abs', node.args[0]));
    const nextExponent = exponentPlusOneNode(node.args[1], exponent, variable);
    return integralDivide(
      integralPower(node.args[0], nextExponent.clone()),
      nextExponent
    );
  }

  if (node.isOperatorNode && node.op === '^' && node.args[1].isConstantNode &&
      Number(node.args[1].value) === 2 && node.args[0].isFunctionNode &&
      node.args[0].args.length === 1 && node.args[0].args[0].isSymbolNode &&
      node.args[0].args[0].name === variable) {
    const argument = node.args[0].args[0];
    if (node.args[0].fn.name === 'sec') return integralFunction('tan', argument);
    if (node.args[0].fn.name === 'csc') {
      return integralOperator('-', 'unaryMinus', [integralFunction('cot', argument)]);
    }
  }

  if (node.isOperatorNode && node.op === '^' &&
      isIndependentOf(node.args[0], variable) &&
      node.args[1].isSymbolNode && node.args[1].name === variable) {
    return integralDivide(node, integralFunction('log', node.args[0]));
  }

  if (node.isOperatorNode && node.op === '/' &&
      isIndependentOf(node.args[0], variable) &&
      node.args[1].isSymbolNode && node.args[1].name === variable) {
    return integralMultiply(
      node.args[0],
      integralFunction('log', integralFunction('abs', node.args[1]))
    );
  }

  if (node.isOperatorNode && node.op === '/' &&
      isIndependentOf(node.args[0], variable)) {
    const denominator = node.args[1];
    let exponent;
    if (denominator.isOperatorNode && denominator.op === '^' &&
        denominator.args[0].isSymbolNode && denominator.args[0].name === 'e') {
      exponent = denominator.args[1];
    } else if (denominator.isFunctionNode && denominator.fn.name === 'exp' &&
        denominator.args.length === 1) {
      exponent = denominator.args[0];
    }

    if (exponent) {
      const exponentDerivative = math.simplify(math.derivative(exponent, variable));
                     if (!isIndependentOf(exponentDerivative, variable) || exponentDerivative.toString() === '0') {
        return null;
      }
      return integralOperator('-', 'unaryMinus', [
        integralDivide(
          node.args[0],
          integralMultiply(exponentDerivative, denominator)
        )
      ]);
    }
  }

  if (node.isFunctionNode && node.args.length === 1 &&
      node.args[0].isSymbolNode && node.args[0].name === variable) {
    const argument = node.args[0];
    switch (node.fn.name) {
      case 'asin':
      case 'arcsin':
        return integralOperator('+', 'add', [
          integralMultiply(argument, integralFunction('asin', argument.clone())),
          integralFunction('sqrt', integralOperator('-', 'subtract', [
            math.parse('1'), integralPower(argument.clone(), math.parse('2'))
          ]))
        ]);
      case 'acos':
      case 'arccos':
        return integralOperator('-', 'subtract', [
          integralMultiply(argument, integralFunction('acos', argument.clone())),
          integralFunction('sqrt', integralOperator('-', 'subtract', [
            math.parse('1'), integralPower(argument.clone(), math.parse('2'))
          ]))
        ]);
      case 'atan':
      case 'arctan':
        return integralOperator('-', 'subtract', [
          integralMultiply(argument, integralFunction('atan', argument.clone())),
          integralDivide(integralFunction('log', integralOperator('+', 'add', [
            math.parse('1'), integralPower(argument.clone(), math.parse('2'))
          ])), math.parse('2'))
        ]);
      case 'acot':
      case 'arccot':
        return integralOperator('+', 'add', [
          integralMultiply(argument, integralFunction('acot', argument.clone())),
          integralDivide(integralFunction('log', integralOperator('+', 'add', [
            math.parse('1'), integralPower(argument.clone(), math.parse('2'))
          ])), math.parse('2'))
        ]);
      case 'asec':
      case 'arcsec':
        return integralOperator('-', 'subtract', [
          integralMultiply(argument, integralFunction('asec', argument.clone())),
          integralMultiply(integralFunction('sign', argument.clone()), integralFunction('log', integralFunction('abs', integralOperator('+', 'add', [
            argument.clone(), integralFunction('sqrt', integralOperator('-', 'subtract', [
              integralPower(argument.clone(), math.parse('2')), math.parse('1')
            ]))
          ]))))
        ]);
      case 'acsc':
      case 'arccsc':
        return integralOperator('+', 'add', [
          integralMultiply(argument, integralFunction('acsc', argument.clone())),
          integralMultiply(integralFunction('sign', argument.clone()), integralFunction('log', integralFunction('abs', integralOperator('+', 'add', [
            argument.clone(), integralFunction('sqrt', integralOperator('-', 'subtract', [
              integralPower(argument.clone(), math.parse('2')), math.parse('1')
            ]))
          ]))))
        ]);
      case 'sin': return integralOperator('-', 'unaryMinus', [integralFunction('cos', argument)]);
      case 'cos': return integralFunction('sin', argument);
      case 'tan':
        return integralOperator('-', 'unaryMinus', [
          integralFunction('log', integralFunction('abs', integralFunction('cos', argument)))
        ]);
      case 'cot':
        return integralFunction('log', integralFunction('abs', integralFunction('sin', argument)));
      case 'sec':
        return integralFunction('log', integralFunction('abs', integralOperator('+', 'add', [
          integralFunction('sec', argument),
          integralFunction('tan', argument)
        ])));
      case 'csc':
        return integralFunction('log', integralFunction('abs', integralOperator('-', 'subtract', [
          integralFunction('csc', argument),
          integralFunction('cot', argument)
        ])));
      case 'exp': return node;
      case 'log':
        return integralOperator('-', 'subtract', [
          integralMultiply(argument, integralFunction('log', argument)),
          argument
        ]);
    }
  }

  return null;
}

function collectSubstitutionCandidates(node, variable) {
  const candidates = new Map();
  node.traverse((child) => {
    if (child.isSymbolNode || child.isConstantNode || isIndependentOf(child, variable)) return;
    candidates.set(child.toString(), child);
  });
  return [...candidates.values()]
    .filter((candidate) => candidate.toString() !== node.toString())
    .sort((left, right) => left.toString().length - right.toString().length);
}

function replaceExpression(node, expression, replacement) {
  const expressionText = expression.toString();
  return node.transform((child) =>
    child.toString() === expressionText ? replacement.clone() : child
  );
}

function tryUSubstitution(node, steps, variable) {
  for (const inner of collectSubstitutionCandidates(node, variable)) {
    try {
      const innerDerivative = math.derivative(inner, variable);
      if (math.simplify(innerDerivative).toString() === '0') continue;

      const quotient = math.simplify(integralDivide(node, innerDerivative));
      const u = new math.SymbolNode('u');
      const quotientInU = replaceExpression(quotient, inner, u);
      if (!isIndependentOf(quotientInU, variable)) continue;

      const substitutionSteps = [];
      const integratedInU = integrateWithSteps(quotientInU, substitutionSteps, 'u', {
        allowSubstitution: false,
        allowRewrite: true
      });
      const result = replaceExpression(integratedInU, u, inner);
      steps.push(`Try u-substitution: let ${formatMath(u)} = ${formatMath(inner)}, so du/d${variable} = ${formatMath(innerDerivative)}.`);
      steps.push(`Rewrite the integrand in u: ${formatMath(quotientInU)} du.`);
      steps.push(...substitutionSteps);
      steps.push(`Substitute back: ${formatMath(result)} + C.`);
      return result;
    } catch (error) {
      // Another candidate may still provide a valid substitution.
    }
  }
  return null;
}

function expandForIntegration(node) {
  if (node.isParenthesisNode) return expandForIntegration(node.content);
  if (node.isFunctionNode) {
    return new math.FunctionNode(node.fn, node.args.map(expandForIntegration));
  }
  if (!node.isOperatorNode) return node.clone();

  const args = node.args.map(expandForIntegration);
  if (node.op === '/' && args.length === 2) {
    return integralMultiply(args[0], integralPower(args[1], math.parse('-1')));
  }
  if (node.op === '*' && args.length === 2) {
    const [left, right] = args;
    if (left.isOperatorNode && (left.op === '+' || left.op === '-')) {
      return integralOperator(left.op, left.fn, left.args.map((term) =>
        expandForIntegration(integralMultiply(term, right))
      ));
    }
    if (right.isOperatorNode && (right.op === '+' || right.op === '-')) {
      return integralOperator(right.op, right.fn, right.args.map((term) =>
        expandForIntegration(integralMultiply(left, term))
      ));
    }
  }
  return integralOperator(node.op, node.fn, args);
}

function rewriteTrigonometricForIntegration(node) {
  let identityUsed = '';
  const expression = node.transform((child) => {
    if (!child.isOperatorNode) return child;

    if (child.op === '^' && child.args[1].isConstantNode &&
        Number(child.args[1].value) === 2 && child.args[0].isFunctionNode &&
        child.args[0].args.length === 1) {
      const trigName = child.args[0].fn.name;
      const argument = child.args[0].args[0];
      if (trigName === 'sin' || trigName === 'cos') {
        const doubledArgument = integralMultiply(math.parse('2'), argument.clone());
        const identityOperator = trigName === 'sin' ? '-' : '+';
        const identityFunction = trigName === 'sin' ? 'subtract' : 'add';
        const numerator = integralOperator(identityOperator, identityFunction, [
          math.parse('1'),
          integralFunction('cos', doubledArgument)
        ]);
        identityUsed = `${trigName}^2 power-reduction identity`;
        return integralDivide(numerator, math.parse('2'));
      }
      if (trigName === 'tan') {
        identityUsed = 'tan^2 identity';
        return integralOperator('-', 'subtract', [
          integralPower(integralFunction('sec', argument.clone()), math.parse('2')),
          math.parse('1')
        ]);
      }
    }

    if (child.op !== '*' || child.args.length !== 2 ||
        !child.args.every((factor) => factor.isFunctionNode && factor.args.length === 1)) {
      return child;
    }

    const [left, right] = child.args;
    const leftName = left.fn.name;
    const rightName = right.fn.name;
    const leftArgument = left.args[0];
    const rightArgument = right.args[0];
    let numerator;

    if (leftArgument.toString() === rightArgument.toString() &&
        ((leftName === 'sin' && rightName === 'cos') ||
         (leftName === 'cos' && rightName === 'sin'))) {
      identityUsed = 'double-angle product identity';
      numerator = integralFunction('sin', integralMultiply(math.parse('2'), leftArgument.clone()));
    } else if (leftName === 'sin' && rightName === 'cos') {
      identityUsed = 'sine-cosine product-to-sum identity';
      numerator = integralOperator('+', 'add', [
        integralFunction('sin', integralOperator('+', 'add', [leftArgument.clone(), rightArgument.clone()])),
        integralFunction('sin', integralOperator('-', 'subtract', [leftArgument.clone(), rightArgument.clone()]))
      ]);
    } else if (leftName === 'cos' && rightName === 'sin') {
      identityUsed = 'sine-cosine product-to-sum identity';
      numerator = integralOperator('+', 'add', [
        integralFunction('sin', integralOperator('+', 'add', [leftArgument.clone(), rightArgument.clone()])),
        integralFunction('sin', integralOperator('-', 'subtract', [rightArgument.clone(), leftArgument.clone()]))
      ]);
    } else if (leftName === 'sin' && rightName === 'sin') {
      identityUsed = 'sine product-to-sum identity';
      numerator = integralOperator('-', 'subtract', [
        integralFunction('cos', integralOperator('-', 'subtract', [leftArgument.clone(), rightArgument.clone()])),
        integralFunction('cos', integralOperator('+', 'add', [leftArgument.clone(), rightArgument.clone()]))
      ]);
    } else if (leftName === 'cos' && rightName === 'cos') {
      identityUsed = 'cosine product-to-sum identity';
      numerator = integralOperator('+', 'add', [
        integralFunction('cos', integralOperator('-', 'subtract', [leftArgument.clone(), rightArgument.clone()])),
        integralFunction('cos', integralOperator('+', 'add', [leftArgument.clone(), rightArgument.clone()]))
      ]);
    }

    return numerator ? integralDivide(numerator, math.parse('2')) : child;
  });
  const simplifiedExpression = math.simplify(expression);
  const normalizedSigns = simplifiedExpression.transform((child) => {
    if (!child.isFunctionNode || child.args.length !== 1) return child;
    const argument = child.args[0];
    if (!argument.isOperatorNode || argument.fn !== 'unaryMinus') return child;
    if (child.fn.name === 'sin') {
      return integralOperator('-', 'unaryMinus', [integralFunction('sin', argument.args[0].clone())]);
    }
    if (child.fn.name === 'cos') return integralFunction('cos', argument.args[0].clone());
    return child;
  });
  return { expression: math.simplify(normalizedSigns), identityUsed };
}

function binomialCoefficient(n, k) {
  let coefficient = 1;
  for (let index = 1; index <= k; index++) {
    coefficient = coefficient * (n - index + 1) / index;
  }
  return coefficient;
}

function trigPower(base, exponent) {
  if (exponent === 0) return math.parse('1');
  if (exponent === 1) return base.clone();
  return integralPower(base.clone(), math.parse(String(exponent)));
}

function sumExpressions(expressions) {
  if (!expressions.length) return math.parse('0');
  return math.simplify(expressions.slice(1).reduce(
    (sum, expression) => integralOperator('+', 'add', [sum, expression]),
    expressions[0]
  ));
}

function scaledPowerTerm(coefficient, base, exponent) {
  const term = trigPower(base, exponent);
  if (coefficient === 1) return term;
  if (coefficient === -1) return integralOperator('-', 'unaryMinus', [term]);
  return integralMultiply(math.parse(String(coefficient)), term);
}

function integrateTrigPowerByIdentity(node, steps, variable, options) {
  if (!node.isOperatorNode || node.op !== '^' || !node.args[1].isConstantNode) return null;

  let base = node.args[0];
  while (base.isParenthesisNode) base = base.content;
  const exponent = Number(node.args[1].value);
  if (!base.isFunctionNode || base.args.length !== 1 ||
      !base.args[0].isSymbolNode || base.args[0].name !== variable ||
      !Number.isInteger(exponent) || exponent < 1) return null;

  const name = base.fn.name;
  const trig = base.clone();
  const variableNode = new math.SymbolNode(variable);
  const substitutionName = variable === 'u' ? 'v' : 'u';
  let result;

  if ((name === 'sin' || name === 'cos') && exponent % 2 === 1) {
    const halfPower = (exponent - 1) / 2;
    const terms = [];
    for (let index = 0; index <= halfPower; index++) {
      const sign = index % 2 === 0 ? 1 : -1;
      const coefficient = sign * binomialCoefficient(halfPower, index) / (2 * index + 1);
      const factor = name === 'sin' ? integralFunction('cos', variableNode) : integralFunction('sin', variableNode);
      terms.push(scaledPowerTerm(name === 'sin' ? -coefficient : coefficient, factor, 2 * index + 1));
    }
    result = sumExpressions(terms);
    if (name === 'sin') {
      steps.push(`Use sin^2(${variable}) = 1 - cos^2(${variable}) to save one sine factor: ${formatMath(node)} = sin(${variable}) (1 - cos^2(${variable}))^${halfPower}.`);
      steps.push(`Let ${substitutionName} = cos(${variable}), so d${substitutionName} = -sin(${variable}) d${variable}; expand and integrate the resulting polynomial in ${substitutionName}.`);
    } else {
      steps.push(`Use cos^2(${variable}) = 1 - sin^2(${variable}) to save one cosine factor: ${formatMath(node)} = cos(${variable}) (1 - sin^2(${variable}))^${halfPower}.`);
      steps.push(`Let ${substitutionName} = sin(${variable}), so d${substitutionName} = cos(${variable}) d${variable}; expand and integrate the resulting polynomial in ${substitutionName}.`);
    }
    steps.push(`Substitute back to obtain ${formatMath(result)} + C.`);
    return result;
  }

  if ((name === 'sin' || name === 'cos') && exponent % 2 === 0) {
    const halfPower = exponent / 2;
    const denominator = 2 ** exponent;
    const terms = [math.parse(String(binomialCoefficient(exponent, halfPower) / denominator))];
    for (let index = 1; index <= halfPower; index++) {
      const sign = name === 'sin' && index % 2 === 1 ? -1 : 1;
      const coefficient = sign * 2 * binomialCoefficient(exponent, halfPower - index) / denominator;
      const multipleAngle = integralMultiply(math.parse(String(2 * index)), variableNode.clone());
      terms.push(integralMultiply(
        math.parse(String(coefficient)),
        integralFunction('cos', multipleAngle)
      ));
    }
    const rewritten = sumExpressions(terms);
    const integrationSteps = [];
    result = integrateWithSteps(rewritten, integrationSteps, variable, options);
    steps.push(`Apply the power-reduction identity to rewrite ${formatMath(node)} as ${formatMath(rewritten)}.`);
    steps.push(...integrationSteps);
    return result;
  }

  if (name === 'tan' || name === 'cot') {
    const u = new math.SymbolNode(substitutionName);
    const polynomialTerms = [];
    let remainingPower = exponent;
    let remainderSign = 1;
    while (remainingPower >= 2) {
      polynomialTerms.push(scaledPowerTerm(remainderSign, u, remainingPower - 2));
      remainderSign *= -1;
      remainingPower -= 2;
    }
    const remainderNumerator = remainingPower === 0 ? math.parse('1') : u.clone();
    const remainder = integralDivide(
      scaledPowerTerm(remainderSign, remainderNumerator, 1),
      integralOperator('+', 'add', [math.parse('1'), integralPower(u.clone(), math.parse('2'))])
    );
    let divisionResult = polynomialTerms[0];
    for (const term of [...polynomialTerms.slice(1), remainder]) {
      if (term.isOperatorNode && term.fn === 'unaryMinus') {
        divisionResult = integralOperator('-', 'subtract', [divisionResult, term.args[0]]);
      } else {
        divisionResult = integralOperator('+', 'add', [divisionResult, term]);
      }
    }
    const primitiveTerms = [];
    let power = exponent - 2;
    let sign = 1;
    while (power >= 0) {
      const coefficient = sign / (power + 1) * (name === 'cot' ? -1 : 1);
      primitiveTerms.push(scaledPowerTerm(coefficient, base, power + 1));
      sign *= -1;
      power -= 2;
    }
    if (exponent % 2 === 0) {
      primitiveTerms.push(scaledPowerTerm(sign, variableNode, 1));
    } else if (name === 'tan') {
      primitiveTerms.push(scaledPowerTerm(-sign, integralFunction('log', integralFunction('abs', integralFunction('cos', variableNode.clone()))), 1));
    } else {
      primitiveTerms.push(scaledPowerTerm(sign, integralFunction('log', integralFunction('abs', integralFunction('sin', variableNode.clone()))), 1));
    }
    result = sumExpressions(primitiveTerms);
    const trigIdentity = name === 'tan' ? 'sec^2(x) = 1 + tan^2(x)' : 'csc^2(x) = 1 + cot^2(x)';
    const substitution = name === 'tan'
      ? `Let ${substitutionName} = tan(${variable}), so d${substitutionName} = sec^2(${variable}) d${variable}.`
      : `Let ${substitutionName} = cot(${variable}), so d${substitutionName} = -csc^2(${variable}) d${variable}.`;
    steps.push(`Use ${trigIdentity}. ${substitution} Then ${formatMath(node)} d${variable} becomes ${name === 'tan' ? '' : '-'}${substitutionName}^${exponent}/(1 + ${substitutionName}^2) d${substitutionName}.`);
    steps.push(name === 'tan'
      ? `Polynomial division gives ${substitutionName}^${exponent}/(1 + ${substitutionName}^2) = ${formatMath(divisionResult)}.`
      : `Polynomial division gives ${substitutionName}^${exponent}/(1 + ${substitutionName}^2) = ${formatMath(divisionResult)}; keep the leading minus from d${substitutionName} = -csc^2(${variable}) d${variable}.`);
    steps.push(`Integrate the polynomial and remainder, then substitute ${substitutionName} = ${name}(${variable}) to get ${formatMath(result)} + C.`);
    return result;
  }

  if (name === 'sec' || name === 'csc') {
    const isSec = name === 'sec';
    const sign = isSec ? 1 : -1;
    if (exponent % 2 === 0) {
      const halfPower = (exponent - 2) / 2;
      const u = isSec ? integralFunction('tan', variableNode.clone()) : integralFunction('cot', variableNode.clone());
      const terms = [];
      for (let index = 0; index <= halfPower; index++) {
        const coefficient = sign * binomialCoefficient(halfPower, index) / (2 * index + 1);
        terms.push(scaledPowerTerm(coefficient, u, 2 * index + 1));
      }
      result = sumExpressions(terms);
      steps.push(isSec
        ? `Use sec^2(${variable}) = 1 + tan^2(${variable}) and let ${substitutionName} = tan(${variable}), d${substitutionName} = sec^2(${variable}) d${variable}.`
        : `Use csc^2(${variable}) = 1 + cot^2(${variable}) and let ${substitutionName} = cot(${variable}), d${substitutionName} = -csc^2(${variable}) d${variable}.`);
      steps.push(`Expand the resulting power of 1 + ${substitutionName}^2 and integrate each polynomial term to get ${formatMath(result)} + C.`);
      return result;
    }

    const u = integralOperator('+', 'add', [
      integralFunction(name, variableNode.clone()),
      integralFunction(isSec ? 'tan' : 'cot', variableNode.clone())
    ]);
    const terms = [];
    for (let index = 0; index <= exponent - 1; index++) {
      const power = exponent - 2 - 2 * index;
      const coefficient = sign * binomialCoefficient(exponent - 1, index) / (2 ** (exponent - 1));
      const primitive = power === -1
        ? integralFunction('log', integralFunction('abs', u.clone()))
        : integralDivide(integralPower(u.clone(), math.parse(String(power + 1))), math.parse(String(power + 1)));
      terms.push(integralMultiply(math.parse(String(coefficient)), primitive));
    }
    result = sumExpressions(terms);
    if (exponent === 3) {
      const boundary = integralOperator(isSec ? '+' : '-', isSec ? 'add' : 'subtract', [
        isSec
          ? integralMultiply(integralFunction('sec', variableNode.clone()), integralFunction('tan', variableNode.clone()))
          : integralOperator('-', 'unaryMinus', [integralMultiply(
            integralFunction('csc', variableNode.clone()),
            integralFunction('cot', variableNode.clone())
          )]),
        integralFunction('log', integralFunction('abs', u.clone()))
      ]);
      result = integralDivide(boundary, math.parse('2'));
    }
    steps.push(isSec
      ? `Let ${substitutionName} = sec(${variable}) + tan(${variable}); then d${substitutionName} = sec(${variable}) ${substitutionName} d${variable} and sec(${variable}) = (${substitutionName} + 1/${substitutionName})/2.`
      : `Let ${substitutionName} = csc(${variable}) + cot(${variable}); then d${substitutionName} = -csc(${variable}) ${substitutionName} d${variable} and csc(${variable}) = (${substitutionName} + 1/${substitutionName})/2.`);
    steps.push(`Expand in powers of u, integrate, and substitute back to obtain ${formatMath(result)} + C.`);
    return result;
  }

  return null;
}

function multiplyPolynomialCoefficients(left, right) {
  const product = Array(left.length + right.length - 1).fill(0);
  left.forEach((leftCoefficient, leftIndex) => right.forEach((rightCoefficient, rightIndex) => {
    product[leftIndex + rightIndex] += leftCoefficient * rightCoefficient;
  }));
  return trimPolynomial(product);
}

function binomialEvenPower(constant, squareCoefficient, exponent) {
  const coefficients = Array(exponent * 2 + 1).fill(0);
  for (let index = 0; index <= exponent; index++) {
    coefficients[index * 2] = binomialCoefficient(exponent, index) *
      constant ** (exponent - index) * squareCoefficient ** index;
  }
  return trimPolynomial(coefficients);
}

function shiftPolynomial(coefficients, degree) {
  return [...Array(degree).fill(0), ...coefficients];
}

function integratePolynomialInVariable(coefficients, variable, steps) {
  const polynomial = polynomialNode(trimPolynomial(coefficients), variable);
  const polynomialSteps = [];
  const result = integrateWithSteps(polynomial, polynomialSteps, variable, {
    allowSubstitution: false,
    allowRewrite: false,
    allowTrigRewrite: false
  });
  steps.push(...polynomialSteps);
  return result;
}

function trigPowerFactor(node, variable) {
  node = unwrapParentheses(node);
  let exponent = 1;
  if (node.isOperatorNode && node.op === '^' && node.args[1].isConstantNode) {
    exponent = Number(node.args[1].value);
    node = unwrapParentheses(node.args[0]);
  }
  if (!node.isFunctionNode || node.args.length !== 1 ||
      !node.args[0].isSymbolNode || node.args[0].name !== variable ||
      !Number.isInteger(exponent) || exponent < 1) return null;
  return { name: node.fn.name, exponent };
}

function flattenProduct(node, factors) {
  node = unwrapParentheses(node);
  if (node.isOperatorNode && node.op === '*' && node.args.length === 2) {
    flattenProduct(node.args[0], factors);
    flattenProduct(node.args[1], factors);
  } else {
    factors.push(node);
  }
}

function evenTrigPowerFourier(name, exponent) {
  const halfPower = exponent / 2;
  const denominator = 2 ** exponent;
  const terms = new Map([[0, binomialCoefficient(exponent, halfPower) / denominator]]);
  for (let index = 1; index <= halfPower; index++) {
    const sign = name === 'sin' && index % 2 === 1 ? -1 : 1;
    const frequency = 2 * index;
    terms.set(frequency, sign * 2 * binomialCoefficient(exponent, halfPower - index) / denominator);
  }
  return terms;
}

function multiplyFourierTerms(left, right) {
  const product = new Map();
  const add = (frequency, coefficient) => {
    product.set(frequency, (product.get(frequency) || 0) + coefficient);
  };
  left.forEach((leftCoefficient, leftFrequency) => right.forEach((rightCoefficient, rightFrequency) => {
    const coefficient = leftCoefficient * rightCoefficient;
    if (leftFrequency === 0) {
      add(rightFrequency, coefficient);
    } else if (rightFrequency === 0) {
      add(leftFrequency, coefficient);
    } else {
      add(leftFrequency + rightFrequency, coefficient / 2);
      add(Math.abs(leftFrequency - rightFrequency), coefficient / 2);
    }
  }));
  return product;
}

function integrateEvenSineCosineProduct(sinePower, cosinePower, variable) {
  const fourier = multiplyFourierTerms(
    evenTrigPowerFourier('sin', sinePower),
    evenTrigPowerFourier('cos', cosinePower)
  );
  const variableNode = new math.SymbolNode(variable);
  return sumExpressions([...fourier.entries()].map(([frequency, coefficient]) =>
    frequency === 0
      ? integralMultiply(math.parse(String(coefficient)), variableNode.clone())
      : integralMultiply(
        math.parse(String(coefficient / frequency)),
        integralFunction('sin', integralMultiply(math.parse(String(frequency)), variableNode.clone()))
      )
  ));
}

function integrateMixedTrigProduct(node, steps, variable) {
  const factors = [];
  flattenProduct(node, factors);
  if (factors.length !== 2) return null;
  const left = trigPowerFactor(factors[0], variable);
  const right = trigPowerFactor(factors[1], variable);
  if (!left || !right) return null;

  const pairs = [[left, right], [right, left]];
  const substitutionName = variable === 'u' ? 'v' : 'u';
  let sineCosine = pairs.find(([first, second]) =>
    first.name === 'sin' && second.name === 'cos'
  );
  if (sineCosine) {
    const [sine, cosine] = sineCosine;
    if (sine.exponent % 2 === 0 && cosine.exponent % 2 === 0) {
      const result = integrateEvenSineCosineProduct(sine.exponent, cosine.exponent, variable);
      steps.push(`Use power-reduction and product-to-sum identities to rewrite ${formatMath(node)} as a sum of cosines.`);
      steps.push(`Integrate each cosine term to obtain ${formatMath(result)} + C.`);
      return result;
    }

    const u = new math.SymbolNode(substitutionName);
    let polynomial;
    let inner;
    let sign;
    if (sine.exponent % 2 === 1) {
      polynomial = shiftPolynomial(
        binomialEvenPower(1, -1, (sine.exponent - 1) / 2),
        cosine.exponent
      );
      inner = integralFunction('cos', new math.SymbolNode(variable));
      sign = -1;
      steps.push(`Save one factor of sin(${variable}) and use sin^2(${variable}) = 1 - cos^2(${variable}). Let ${substitutionName} = cos(${variable}), so d${substitutionName} = -sin(${variable}) d${variable}; expand and integrate the resulting polynomial in ${substitutionName}.`);
    } else {
      polynomial = multiplyPolynomialCoefficients(
        shiftPolynomial([1], sine.exponent),
        binomialEvenPower(1, -1, (cosine.exponent - 1) / 2)
      );
      inner = integralFunction('sin', new math.SymbolNode(variable));
      sign = 1;
      steps.push(`Save one factor of cos(${variable}) and use cos^2(${variable}) = 1 - sin^2(${variable}). Let ${substitutionName} = sin(${variable}), so d${substitutionName} = cos(${variable}) d${variable}; expand and integrate the resulting polynomial in ${substitutionName}.`);
    }
    const polynomialIntegral = integratePolynomialInVariable(polynomial, substitutionName, steps);
    const signedIntegral = sign === 1
      ? polynomialIntegral
      : integralOperator('-', 'unaryMinus', [polynomialIntegral]);
    const result = replaceExpression(signedIntegral, u, inner);
    steps.push(`Expand in ${substitutionName}, integrate term by term, and substitute back to obtain ${formatMath(result)} + C.`);
    return result;
  }

  const tangentSecant = pairs.find(([first, second]) =>
    first.name === 'tan' && second.name === 'sec'
  );
  if (tangentSecant) {
    const [tangent, secant] = tangentSecant;
    const u = new math.SymbolNode(substitutionName);
    let polynomial;
    let inner;
    if (secant.exponent % 2 === 0) {
      polynomial = multiplyPolynomialCoefficients(
        shiftPolynomial([1], tangent.exponent),
        binomialEvenPower(1, 1, (secant.exponent - 2) / 2)
      );
      inner = integralFunction('tan', new math.SymbolNode(variable));
      steps.push(`Save sec^2(${variable}) and use sec^2(${variable}) = 1 + tan^2(${variable}). Let ${substitutionName} = tan(${variable}), so d${substitutionName} = sec^2(${variable}) d${variable}.`);
    } else if (tangent.exponent % 2 === 1) {
      polynomial = multiplyPolynomialCoefficients(
        shiftPolynomial([1], secant.exponent - 1),
        binomialEvenPower(-1, 1, (tangent.exponent - 1) / 2)
      );
      inner = integralFunction('sec', new math.SymbolNode(variable));
      steps.push(`Save sec(${variable})tan(${variable}) and use tan^2(${variable}) = sec^2(${variable}) - 1. Let ${substitutionName} = sec(${variable}), so d${substitutionName} = sec(${variable})tan(${variable}) d${variable}.`);
    } else return null;
    const polynomialIntegral = integratePolynomialInVariable(polynomial, substitutionName, steps);
    const result = replaceExpression(polynomialIntegral, u, inner);
    steps.push(`Expand in ${substitutionName}, integrate term by term, and substitute back to obtain ${formatMath(result)} + C.`);
    return result;
  }

  const cotangentCosecant = pairs.find(([first, second]) =>
    first.name === 'cot' && second.name === 'csc'
  );
  if (cotangentCosecant) {
    const [cotangent, cosecant] = cotangentCosecant;
    const u = new math.SymbolNode(substitutionName);
    let polynomial;
    let inner;
    if (cosecant.exponent % 2 === 0) {
      polynomial = multiplyPolynomialCoefficients(
        shiftPolynomial([1], cotangent.exponent),
        binomialEvenPower(1, 1, (cosecant.exponent - 2) / 2)
      );
      inner = integralFunction('cot', new math.SymbolNode(variable));
      steps.push(`Save csc^2(${variable}) and use csc^2(${variable}) = 1 + cot^2(${variable}). Let ${substitutionName} = cot(${variable}), so d${substitutionName} = -csc^2(${variable}) d${variable}.`);
    } else if (cotangent.exponent % 2 === 1) {
      polynomial = multiplyPolynomialCoefficients(
        shiftPolynomial([1], cosecant.exponent - 1),
        binomialEvenPower(-1, 1, (cotangent.exponent - 1) / 2)
      );
      inner = integralFunction('csc', new math.SymbolNode(variable));
      steps.push(`Save csc(${variable})cot(${variable}) and use cot^2(${variable}) = csc^2(${variable}) - 1. Let ${substitutionName} = csc(${variable}), so d${substitutionName} = -csc(${variable})cot(${variable}) d${variable}.`);
    } else return null;
    const polynomialIntegral = integratePolynomialInVariable(polynomial, substitutionName, steps);
    const result = integralOperator('-', 'unaryMinus', [replaceExpression(polynomialIntegral, u, inner)]);
    steps.push(`Expand in ${substitutionName}, integrate term by term, and substitute back to obtain ${formatMath(result)} + C.`);
    return result;
  }

  return null;
}

function integrateWithSteps(node, steps, variable, options = {}) {
  const allowSubstitution = options.allowSubstitution !== false;
  const allowRewrite = options.allowRewrite !== false;
  const allowTrigRewrite = options.allowTrigRewrite !== false;
  const elementary = integrateElementary(node, variable);
  if (elementary) {
    steps.push(`Elementary antiderivative: ∫ ${formatMath(node)} d${variable} = ${formatMath(elementary)} + C.`);
    return elementary;
  }

  const exponentialRewrite = integrateExponentialReciprocal(node, steps, variable);
  if (exponentialRewrite) return exponentialRewrite;

  if (node.isOperatorNode && node.args.length === 2 &&
      (node.op === '+' || node.op === '-')) {
    const leftIntegral = integrateWithSteps(node.args[0], steps, variable, options);
    const rightIntegral = integrateWithSteps(node.args[1], steps, variable, options);
    const result = math.simplify(integralOperator(node.op, node.fn, [leftIntegral, rightIntegral]));
    steps.push(`Sum/difference rule: integrate each term to get ${formatMath(result)} + C.`);
    return result;
  }

  if (node.isOperatorNode && node.op === '-' && node.args.length === 1) {
    const integrated = integrateWithSteps(node.args[0], steps, variable, options);
    const result = math.simplify(integralOperator('-', 'unaryMinus', [integrated]));
    steps.push(`Factor out -1 to integrate ${formatMath(node)} as ${formatMath(result)} + C.`);
    return result;
  }

  const mixedTrigResult = integrateMixedTrigProduct(node, steps, variable);
  if (mixedTrigResult) return mixedTrigResult;

  const trigPowerResult = integrateTrigPowerByIdentity(node, steps, variable, options);
  if (trigPowerResult) return trigPowerResult;

  if (node.isOperatorNode && node.op === '*' && node.args.length === 2) {
    const [left, right] = node.args;
    if (isIndependentOf(left, variable)) {
      const integrated = integrateWithSteps(right, steps, variable, options);
      const result = math.simplify(integralMultiply(left, integrated));
      steps.push(`Constant multiple rule: factor out ${formatMath(left)} to get ${formatMath(result)} + C.`);
      return result;
    }
    if (isIndependentOf(right, variable)) {
      const integrated = integrateWithSteps(left, steps, variable, options);
      const result = math.simplify(integralMultiply(right, integrated));
      steps.push(`Constant multiple rule: factor out ${formatMath(right)} to get ${formatMath(result)} + C.`);
      return result;
    }
  }

  if (node.isOperatorNode && node.op === '/' && isIndependentOf(node.args[1], variable)) {
    const numeratorIntegral = integrateWithSteps(node.args[0], steps, variable, options);
    const result = math.simplify(integralDivide(numeratorIntegral, node.args[1]));
    steps.push(`Constant denominator rule: divide the antiderivative by ${formatMath(node.args[1])}.`);
    return result;
  }

  if (allowSubstitution) {
    const substitution = tryUSubstitution(node, steps, variable);
    if (substitution) return substitution;
  }

  if (allowTrigRewrite) {
    const trigRewrite = rewriteTrigonometricForIntegration(node);
    if (trigRewrite.identityUsed && trigRewrite.expression.toString() !== node.toString()) {
      const rewriteSteps = [];
      try {
        const result = integrateWithSteps(trigRewrite.expression, rewriteSteps, variable, {
          allowSubstitution,
          allowRewrite: false,
          allowTrigRewrite: false
        });
        steps.push(`Trigonometric rewrite (${trigRewrite.identityUsed}): ${formatMath(node)} = ${formatMath(trigRewrite.expression)}.`);
        steps.push(...rewriteSteps);
        return result;
      } catch (error) {
        // Continue to algebraic rewriting if this identity did not make the integral elementary.
      }
    }
  }

  if (allowRewrite) {
    if (node.isOperatorNode && node.op === '/' && node.args.length === 2) {
      const polynomialRewrite = dividePolynomials(node.args[0], node.args[1], variable);
      if (polynomialRewrite && polynomialRewrite.toString() !== node.toString()) {
        const rewriteSteps = [];
        try {
          const result = integrateWithSteps(polynomialRewrite, rewriteSteps, variable, {
            allowSubstitution,
            allowRewrite: false,
            allowTrigRewrite
          });
          steps.push(`Polynomial long division: rewrite ${formatMath(node)} as ${formatMath(polynomialRewrite)}.`);
          steps.push(...rewriteSteps);
          return result;
        } catch (error) {
          // Other supported rewrites may still resolve the integral.
        }
      }
    }

    const rewritten = math.simplify(expandForIntegration(node));
    if (rewritten.toString() !== node.toString()) {
      const rewriteSteps = [];
      try {
        const result = integrateWithSteps(rewritten, rewriteSteps, variable, {
          allowSubstitution: true,
          allowRewrite: false,
          allowTrigRewrite
        });
        steps.push(`Rewrite the expression: ${formatMath(node)} = ${formatMath(rewritten)}.`);
        steps.push(...rewriteSteps);
        return result;
      } catch (error) {
        // Keep the most useful unsupported-expression message below.
      }
    }
  }

  throw new Error(`No supported elementary, substitution, or rewrite rule was found for ${node.toString()}.`);
}

function deriveWithSteps(node, steps) {
// for parenthesis nodes, we can just derive the content inside the parentheses
if (node.isParenthesisNode) {
  return deriveWithSteps(node.content, steps);
}
// for constant nodes, the derivative is 0
if (node.isConstantNode) {
  steps.push(`The derivative of a constant is ${formatMath(math.parse('0'))}.`);
  return math.parse('0');
}
// for symbol nodes (like 'x'), the derivative is 1
if (node.isSymbolNode) {
  const derivative = node.name === 'x' ? '1' : '0';
  steps.push(`The derivative of ${formatMath(node)} is ${formatMath(math.parse(derivative))}.`);
  return math.parse(derivative);
}
// for operator nodes, we need to apply the appropriate differentiation rules
if (node.isOperatorNode) {
  const [left, right] = node.args;
// for addition and subtraction, we can derive each side separately
  if (node.args.length === 2 && (node.op === '+' || node.op === '-')) {
    const leftDerivative = deriveWithSteps(left, steps);
    const rightDerivative = deriveWithSteps(right, steps);
    const derivative = math.simplify(
      new math.OperatorNode(node.op, node.fn, [leftDerivative, rightDerivative])
    );
    steps.push(`Sum/difference rule: ${formatMath(leftDerivative)} ${node.op} ${formatMath(rightDerivative)} = ${formatMath(derivative)}.`);
    return derivative;
  }
  // for multiplication, we apply the product rule
  if (node.op === '*') {
    const leftDerivative = deriveWithSteps(left, steps);
    const rightDerivative = deriveWithSteps(right, steps);
    const derivative = math.simplify(new math.OperatorNode('+', 'add', [
      new math.OperatorNode('*', 'multiply', [leftDerivative, right]),
      new math.OperatorNode('*', 'multiply', [left, rightDerivative])
    ]));
    steps.push(`Product rule: ${formatTex(`${leftDerivative.toTex()} \\cdot ${right.toTex()} + ${left.toTex()} \\cdot ${rightDerivative.toTex()}`)} = ${formatMath(derivative)}.`);
    return derivative;
  }
if (node.op === '/') {
  const leftDerivative = deriveWithSteps(left, steps);
    const rightDerivative = deriveWithSteps(right, steps);
    const derivative = math.simplify(new math.OperatorNode('/', 'divide', [
      new math.OperatorNode('-', 'subtract', [
        new math.OperatorNode('*', 'multiply', [leftDerivative, right]),
        new math.OperatorNode('*', 'multiply', [left, rightDerivative])
      ]),
      new math.OperatorNode('^', 'pow', [right, math.parse('2')])
    ]));
    steps.push(`Quotient rule: ${formatTex(`\\frac{${leftDerivative.toTex()} \\cdot ${right.toTex()} - ${left.toTex()} \\cdot ${rightDerivative.toTex()}}{${right.toTex()}^2}`)} = ${formatMath(derivative)}.`);
    return derivative;
  }
  if (node.op === '^') {
    const constantExponent = independentNumericValue(right, 'x');
    if (constantExponent !== null && left.isSymbolNode && left.name === 'x') {
      const loweredExponent = exponentShiftNode(right, constantExponent, -1, 'x');
      const derivative = math.simplify(new math.OperatorNode('*', 'multiply', [
        right.clone(),
        new math.OperatorNode('^', 'pow', [left, loweredExponent.clone()])
      ]));
      steps.push(`Power rule: ${formatTex(`\\frac{d}{dx}\\left(${node.toTex()}\\right) = ${right.toTex()} \\cdot x^{${loweredExponent.toTex()}} = ${derivative.toTex()}`)}.`);
      return derivative;
    }
    if (left.isConstantNode && right.isSymbolNode && right.name === 'x') {
      const base = left.value;
      const derivative = math.simplify(new math.OperatorNode('*', 'multiply', [
        new math.FunctionNode(new math.SymbolNode('log'), [math.parse(String(base))]),
        new math.OperatorNode('^', 'pow', [left, right])
      ]));
      steps.push(`Exponential rule: ${formatTex(`\\frac{d}{dx}\\left(${node.toTex()}\\right) = \\log\\left(${base}\\right) \\cdot ${base}^x = ${derivative.toTex()}`)}.`);
      return derivative;
    }
  }
}
const makeOperator = (op, fn, args) => new math.OperatorNode(op, fn, args);
const multiply = (left, right) => makeOperator('*', 'multiply', [left, right]);
const divide = (left, right) => makeOperator('/', 'divide', [left, right]);
const power = (base, exponent) => makeOperator('^', 'pow', [base, exponent]);
const functionOf = (name, argument) =>
  new math.FunctionNode(new math.SymbolNode(name), [argument]);
const isZero = (expression) => math.simplify(expression).toString() === '0';

if (node.isOperatorNode) {
  const [left, right] = node.args;

  if (node.op === '^') {
    const baseDerivative = deriveWithSteps(left, steps);

    const constantExponent = independentNumericValue(right, 'x');
    if (constantExponent !== null) {
      const loweredExponent = exponentShiftNode(right, constantExponent, -1, 'x');
      const derivative = math.simplify(multiply(
        multiply(right.clone(), power(left, loweredExponent.clone())),
        baseDerivative
      ));
      steps.push(`Power rule with chain rule: ${formatTex(`\\frac{d}{dx}\\left(${node.toTex()}\\right) = ${right.toTex()} \\cdot \\left(${left.toTex()}\\right)^{${loweredExponent.toTex()}} \\cdot ${baseDerivative.toTex()} = ${derivative.toTex()}`)}.`);
      return derivative;
    }

    const exponentDerivative = deriveWithSteps(right, steps);
    const logarithmicDerivative = makeOperator('+', 'add', [
      multiply(exponentDerivative, functionOf('log', left)),
      divide(multiply(right, baseDerivative), left)
    ]);
    const derivative = math.simplify(multiply(node, logarithmicDerivative));
    steps.push(`General power rule: ${formatTex(`\\frac{d}{dx}\\left(${node.toTex()}\\right) = ${node.toTex()} \\cdot \\left(${logarithmicDerivative.toTex()}\\right) = ${derivative.toTex()}`)}.
     Instead of using the general power rule, use logarithmic differentiation to find the derivative using the method taught in AP Calculus.`);
    return derivative;
  }

  const derivative = math.derivative(node, 'x');
  steps.push(`Differentiate ${formatMath(node)}: ${formatMath(derivative)}.`);
  return derivative;
}

if (node.isFunctionNode) {
  if (node.args.length !== 1) {
    throw new Error(`Only single-argument functions are supported: ${node.toString()}.`);
  }

  const argument = node.args[0];
  const argumentDerivative = deriveWithSteps(argument, steps);
  let outerDerivative;

  switch (node.fn.name) {
    case 'asin':
    case 'arcsin':
      outerDerivative = divide(
        math.parse('1'),
        functionOf('sqrt', makeOperator('-', 'subtract', [
          math.parse('1'), power(argument, math.parse('2'))
        ]))
      );
      break;
    case 'acos':
    case 'arccos':
      outerDerivative = makeOperator('-', 'unaryMinus', [divide(
        math.parse('1'),
        functionOf('sqrt', makeOperator('-', 'subtract', [
          math.parse('1'), power(argument, math.parse('2'))
        ]))
      )]);
      break;
    case 'atan':
    case 'arctan':
      outerDerivative = divide(
        math.parse('1'),
        makeOperator('+', 'add', [math.parse('1'), power(argument, math.parse('2'))])
      );
      break;
    case 'acot':
    case 'arccot':
      outerDerivative = makeOperator('-', 'unaryMinus', [divide(
        math.parse('1'),
        makeOperator('+', 'add', [math.parse('1'), power(argument, math.parse('2'))])
      )]);
      break;
    case 'asec':
    case 'arcsec':
      outerDerivative = divide(
        math.parse('1'),
        multiply(
          functionOf('abs', argument),
          functionOf('sqrt', makeOperator('-', 'subtract', [power(argument, math.parse('2')), math.parse('1')]))
        )
      );
      break;
    case 'acsc':
    case 'arccsc':
      outerDerivative = makeOperator('-', 'unaryMinus', [divide(
        math.parse('1'),
        multiply(
          functionOf('abs', argument),
          functionOf('sqrt', makeOperator('-', 'subtract', [power(argument, math.parse('2')), math.parse('1')]))
        )
      )]);
      break;
    case 'sin':
      outerDerivative = functionOf('cos', argument);
      break;
    case 'cos':
      outerDerivative = makeOperator('-', 'unaryMinus', [functionOf('sin', argument)]);
      break;
    case 'tan':
      outerDerivative = divide(math.parse('1'), power(functionOf('cos', argument), math.parse('2')));
      break;
    case 'cot':
      outerDerivative = makeOperator('-', 'unaryMinus', [divide(math.parse('1'), power(functionOf('sin', argument), math.parse('2')))]);
      break;
    case 'sec':
      outerDerivative = multiply(functionOf('sec', argument), functionOf('tan', argument));
      break;
    case 'csc':
      outerDerivative = makeOperator('-', 'unaryMinus', [multiply(functionOf('csc', argument), functionOf('cot', argument))]);
      break;
    case 'exp':
      outerDerivative = functionOf('exp', argument);
      break;
    case 'log':
      outerDerivative = divide(math.parse('1'), argument);
      break;
    case 'log10':
      outerDerivative = divide(
        math.parse('1'),
        multiply(argument, functionOf('log', math.parse('10')))
      );
      break;
    case 'sqrt':
      outerDerivative = divide(
        math.parse('1'),
        multiply(math.parse('2'), functionOf('sqrt', argument))
      );
      break;
    default:
      throw new Error(`The step-by-step rules do not support ${node.fn.name}().`);
  }

  const derivative = math.simplify(multiply(outerDerivative, argumentDerivative));
  steps.push(`Chain rule for ${node.fn.name}: ${formatTex(`${outerDerivative.toTex()} \\cdot ${argumentDerivative.toTex()}`)} = ${formatMath(derivative)}.`);
  return derivative;
}

throw new Error(`The step-by-step rules do not support ${node.toString()}.`);
}