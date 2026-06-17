document.addEventListener('DOMContentLoaded', () => {
    // Total Budget: $1 Trillion
    const TOTAL_BUDGET = 1000000000000;
    
    // Investment Options Definitions
    const items = [
        {
            id: 'school',
            name: 'Modern Public Schools',
            icon: '🏫',
            cost: 30000000, // $30M per school
            color: '#3b82f6', // blue
            description: 'Builds state-of-the-art public schools equipped with modern labs, athletic facilities, and solar roofs (1,000 students/school).',
            formatImpact: (val) => {
                const count = Math.floor(val / 30000000);
                const students = count * 1000;
                return `Builds <strong>${formatNumber(count)}</strong> modern schools, educating <strong>${formatFriendly(students)}</strong> children.`;
            }
        },
        {
            id: 'hospital',
            name: 'State-of-the-Art Hospitals',
            icon: '🏥',
            cost: 100000000, // $100M per hospital
            color: '#f43f5e', // rose
            description: 'Constructs regional trauma hospitals featuring 100 patient beds, advanced diagnostic wings, and emergency units.',
            formatImpact: (val) => {
                const count = Math.floor(val / 100000000);
                const beds = count * 100;
                return `Constructs <strong>${formatNumber(count)}</strong> hospitals, adding <strong>${formatNumber(beds)}</strong> patient beds to capacity.`;
            }
        },
        {
            id: 'rail',
            name: 'High-Speed Rail lines',
            icon: '🚄',
            cost: 100000000, // $100M per mile
            color: '#a855f7', // purple
            description: 'Lays down high-speed passenger rail networks connecting cities to decrease driving commute times and emissions.',
            formatImpact: (val) => {
                const miles = Math.floor(val / 100000000);
                return `Lays down <strong>${formatNumber(miles)}</strong> miles of high-speed passenger rail track.`;
            }
        },
        {
            id: 'solar',
            name: 'Utility-Scale Solar Farms',
            icon: '☀️',
            cost: 1000000, // $1M per MW
            color: '#fbbf24', // yellow/gold
            description: 'Installs utility-scale photovoltaic arrays and battery grids. Every Megawatt (MW) powers ~200 average households.',
            formatImpact: (val) => {
                const mw = Math.floor(val / 1000000);
                const homes = mw * 200;
                return `Installs <strong>${formatNumber(mw)} MW</strong> of solar energy, powering <strong>${formatFriendly(homes)}</strong> households.`;
            }
        },
        {
            id: 'water',
            name: 'Global Clean Water Access',
            icon: '💧',
            cost: 50, // $50 per person
            color: '#06b6d4', // cyan
            description: 'Drills fresh water wells, builds purification plants, and deploys local piping systems in water-scarce communities.',
            formatImpact: (val) => {
                const people = Math.floor(val / 50);
                return `Provides permanent, lifetime clean water access to <strong>${formatFriendly(people)}</strong> people.`;
            }
        },
        {
            id: 'trees',
            name: 'Global Reforestation',
            icon: '🌳',
            cost: 1, // $1 per tree
            color: '#10b981', // emerald green
            description: 'Funds global conservation partnerships to plant native sapling trees in deforested regions, helping capture carbon.',
            formatImpact: (val) => {
                const count = Math.floor(val / 1);
                return `Plants <strong>${formatFriendly(count)}</strong> native trees, reclaiming forests and restoring biodiversity.`;
            }
        },
        {
            id: 'ubi',
            name: 'Universal Basic Income',
            icon: '💸',
            cost: 12000, // $12,000 per person-year ($1k/month)
            color: '#ec4899', // pink
            description: 'Provides a safety net check of $1,000 per month to help individuals cover basic costs of living like rent and food.',
            formatImpact: (val) => {
                const personYears = Math.floor(val / 12000);
                return `Funds UBI ($1,000/month) for <strong>${formatFriendly(personYears)}</strong> people for a full year.`;
            }
        },
        {
            id: 'scholarship',
            name: 'Tuition-Free Scholarships',
            icon: '🎓',
            cost: 100000, // $100k per student (4 years)
            color: '#6366f1', // indigo
            description: 'Covers full four-year undergraduate tuition, textbook stipends, fees, and campus housing for university students.',
            formatImpact: (val) => {
                const count = Math.floor(val / 100000);
                return `Sends <strong>${formatNumber(count)}</strong> students to college completely tuition-free.`;
            }
        }
    ];

    // Current State: Allocation in dollars for each item ID
    const allocations = {};
    items.forEach(item => {
        allocations[item.id] = 0; // Starts at 0, loaded by preset
    });

    // DOM Elements
    const slidersContainer = document.getElementById('sliders-container');
    const impactContainer = document.getElementById('impact-container');
    const remainingBudgetDisplay = document.getElementById('remaining-budget');
    const budgetProgressBar = document.getElementById('budget-progress-bar');
    
    // Preset Buttons
    const presetBalanced = document.getElementById('preset-balanced');
    const presetGreen = document.getElementById('preset-green');
    const presetSocial = document.getElementById('preset-social');
    const presetInfrastructure = document.getElementById('preset-infrastructure');
    
    // Action Buttons
    const resetBudgetBtn = document.getElementById('reset-budget-btn');
    const distributeRemainingBtn = document.getElementById('distribute-remaining-btn');

    // Init
    initSimulator();
    applyPreset('balanced'); // Load balanced by default

    // Setup events
    presetBalanced.addEventListener('click', () => applyPreset('balanced'));
    presetGreen.addEventListener('click', () => applyPreset('green'));
    presetSocial.addEventListener('click', () => applyPreset('social'));
    presetInfrastructure.addEventListener('click', () => applyPreset('infrastructure'));
    
    resetBudgetBtn.addEventListener('click', () => applyPreset('reset'));
    distributeRemainingBtn.addEventListener('click', distributeRemaining);

    // Initial builder
    function initSimulator() {
        slidersContainer.innerHTML = '';
        impactContainer.innerHTML = '';

        items.forEach(item => {
            // Build Slider Group
            const group = document.createElement('div');
            group.className = 'slider-group';
            group.innerHTML = `
                <div class="slider-header">
                    <span class="slider-title">${item.icon} ${item.name}</span>
                    <span class="slider-value-display" id="val-display-${item.id}" style="--theme-color: ${item.color}">$0</span>
                </div>
                <div class="slider-input-wrapper">
                    <input type="range" class="slider-range" id="slider-${item.id}" 
                           min="0" max="${TOTAL_BUDGET}" step="1000000000" value="0" 
                           style="--theme-color: ${item.color}">
                    <span class="slider-percent" id="pct-display-${item.id}">0%</span>
                </div>
            `;
            slidersContainer.appendChild(group);

            // Build Impact Card
            const card = document.createElement('div');
            card.className = 'impact-card';
            card.id = `impact-card-${item.id}`;
            card.style.setProperty('--theme-color', item.color);
            card.innerHTML = `
                <div class="impact-icon">${item.icon}</div>
                <div class="impact-info">
                    <span class="impact-label" style="--theme-color: ${item.color}">${item.name}</span>
                    <span class="impact-num" id="impact-num-${item.id}">$0</span>
                    <span class="impact-description" id="impact-desc-${item.id}"></span>
                </div>
            `;
            impactContainer.appendChild(card);

            // Add Event Listener to Slider
            const sliderInput = document.getElementById(`slider-${item.id}`);
            sliderInput.addEventListener('input', (e) => {
                handleSliderInput(item.id, parseFloat(e.target.value));
            });
        });
    }

    // Handles user sliding input, enforcing the $1T ceiling
    function handleSliderInput(id, newValue) {
        // Calculate sum of other allocations
        let sumOthers = 0;
        items.forEach(item => {
            if (item.id !== id) {
                sumOthers += allocations[item.id];
            }
        });

        // enforce maximum limit based on remaining budget
        const maxAllowed = TOTAL_BUDGET - sumOthers;
        if (newValue > maxAllowed) {
            newValue = maxAllowed;
            document.getElementById(`slider-${id}`).value = newValue;
        }

        allocations[id] = newValue;
        updateUI();
    }

    // Update the entire UI elements
    function updateUI() {
        let totalAllocated = 0;
        
        items.forEach(item => {
            const val = allocations[item.id];
            totalAllocated += val;

            // Update sliders display
            const sliderInput = document.getElementById(`slider-${item.id}`);
            sliderInput.value = val;

            const valDisplay = document.getElementById(`val-display-${item.id}`);
            valDisplay.textContent = formatCurrency(val);

            const pctDisplay = document.getElementById(`pct-display-${item.id}`);
            const pct = ((val / TOTAL_BUDGET) * 100).toFixed(1);
            pctDisplay.textContent = `${pct}%`;

            // Update impact cards
            const card = document.getElementById(`impact-card-${item.id}`);
            const impactNum = document.getElementById(`impact-num-${item.id}`);
            const impactDesc = document.getElementById(`impact-desc-${item.id}`);

            impactNum.textContent = formatCurrency(val);
            impactDesc.innerHTML = val > 0 ? item.formatImpact(val) : item.description;

            // Highlight card if allocated
            if (val > 0) {
                card.style.opacity = '1';
                card.style.transform = '';
            } else {
                card.style.opacity = '0.6';
            }
        });

        // Update Remaining Budget
        const remaining = TOTAL_BUDGET - totalAllocated;
        remainingBudgetDisplay.textContent = formatCurrency(remaining);

        if (remaining === 0) {
            remainingBudgetDisplay.style.color = '#10b981'; // Green if fully allocated
        } else {
            remainingBudgetDisplay.style.color = '#fbbf24'; // Gold
        }

        // Draw progress bar segments
        budgetProgressBar.innerHTML = '';
        items.forEach(item => {
            const val = allocations[item.id];
            if (val > 0) {
                const segment = document.createElement('div');
                segment.className = 'budget-segment';
                segment.style.backgroundColor = item.color;
                segment.style.width = `${(val / TOTAL_BUDGET) * 100}%`;
                segment.setAttribute('title', `${item.name}: ${((val / TOTAL_BUDGET) * 100).toFixed(1)}%`);
                budgetProgressBar.appendChild(segment);
            }
        });

        // Add empty spacer if not fully allocated
        if (remaining > 0) {
            const spacer = document.createElement('div');
            spacer.className = 'budget-segment';
            spacer.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
            spacer.style.width = `${(remaining / TOTAL_BUDGET) * 100}%`;
            spacer.setAttribute('title', `Unallocated: ${((remaining / TOTAL_BUDGET) * 100).toFixed(1)}%`);
            budgetProgressBar.appendChild(spacer);
        }
    }

    // Distributes whatever budget remains evenly across all items
    function distributeRemaining() {
        let currentTotal = 0;
        items.forEach(item => {
            currentTotal += allocations[item.id];
        });

        const remaining = TOTAL_BUDGET - currentTotal;
        if (remaining <= 0) return;

        const portion = Math.floor(remaining / items.length);
        items.forEach(item => {
            allocations[item.id] += portion;
        });

        // Make sure small rounding errors are clean
        let newTotal = 0;
        items.forEach(item => {
            newTotal += allocations[item.id];
        });
        const diff = TOTAL_BUDGET - newTotal;
        if (diff !== 0) {
            allocations[items[0].id] += diff;
        }

        updateUI();
    }

    // Applies pre-configured budget distributions
    function applyPreset(name) {
        // Clear all allocations first
        items.forEach(item => {
            allocations[item.id] = 0;
        });

        if (name === 'balanced') {
            // $125 Billion each (exactly 12.5% each)
            const portion = TOTAL_BUDGET / items.length;
            items.forEach(item => {
                allocations[item.id] = portion;
            });
        } else if (name === 'green') {
            // Reforestation, solar energy, rail and water
            allocations['trees'] = 150000000000;       // $150B
            allocations['solar'] = 450000000000;       // $450B
            allocations['rail'] = 300000000000;        // $300B
            allocations['water'] = 100000000000;       // $100B
        } else if (name === 'social') {
            // UBI, Scholarships, Water, Schools
            allocations['ubi'] = 500000000000;         // $500B (UBI)
            allocations['scholarship'] = 200000000000; // $200B (Scholarships)
            allocations['school'] = 150000000000;      // $150B (Schools)
            allocations['water'] = 150000000000;       // $150B (Water)
        } else if (name === 'infrastructure') {
            // High Speed Rail, Hospitals, Schools, Solar
            allocations['rail'] = 400000000000;        // $400B
            allocations['hospital'] = 200000000000;    // $200B
            allocations['school'] = 200000000000;      // $200B
            allocations['solar'] = 200000000000;       // $200B
        }
        // 'reset' preset leaves everything at 0

        updateUI();
    }

    // Helper: Formats numbers with commas
    function formatNumber(num) {
        return num.toLocaleString();
    }

    // Helper: Formats numbers friendly (e.g. 1.5M, 2.3B)
    function formatFriendly(num) {
        if (num >= 1000000000) {
            return (num / 1000000000).toFixed(1).replace(/\.0$/, '') + ' Billion';
        }
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1).replace(/\.0$/, '') + ' Million';
        }
        return num.toLocaleString();
    }

    // Helper: Formats currency displays
    function formatCurrency(value) {
        if (value === 0) return '$0';
        if (value >= 1000000000000) {
            return '$' + (value / 1000000000000).toFixed(2).replace(/\.00$/, '') + ' Trillion';
        }
        if (value >= 1000000000) {
            return '$' + (value / 1000000000).toFixed(1).replace(/\.0$/, '') + ' Billion';
        }
        if (value >= 1000000) {
            return '$' + (value / 1000000).toFixed(1).replace(/\.0$/, '') + ' Million';
        }
        return '$' + value.toLocaleString();
    }
});
