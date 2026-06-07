/* ============================================================
   SISTEMA INTEGRAL DE NUTRICIÓN DE PRECISIÓN PARA DIABÉTICOS
   script.js - Funcionalidad completa v4.0 CORREGIDA
   Incluye evaluación de 8 preguntas con retroalimentación detallada
   ============================================================ */

const nutritionalDB = {
    proteins: [
        { name: 'Pechuga de Pollo', cal: 165, prot: 31, carb: 0, fat: 3.6 },
        { name: 'Salmón', cal: 208, prot: 20, carb: 0, fat: 13 },
        { name: 'Tilapia', cal: 96, prot: 20, carb: 0, fat: 1.7 },
        { name: 'Tofu Firme', cal: 83, prot: 8, carb: 2, fat: 4.8 },
        { name: 'Huevos', cal: 155, prot: 13, carb: 1.1, fat: 11 },
        { name: 'Lentejas Cocidas', cal: 116, prot: 9, carb: 20, fat: 0.4 }
    ],
    carbs: [
        { name: 'Quinoa Cocida', cal: 120, prot: 4.4, carb: 21, fat: 1.9 },
        { name: 'Arroz Integral', cal: 111, prot: 2.6, carb: 23, fat: 0.9 },
        { name: 'Camote Asado', cal: 90, prot: 1.6, carb: 20, fat: 0.1 },
        { name: 'Avena', cal: 389, prot: 16.9, carb: 66, fat: 6.9 }
    ],
    vegetables: [
        { name: 'Brócoli', cal: 34, prot: 2.8, carb: 7, fat: 0.4 },
        { name: 'Espinacas', cal: 23, prot: 2.9, carb: 3.6, fat: 0.4 },
        { name: 'Calabacín', cal: 17, prot: 1.2, carb: 3.1, fat: 0.3 },
        { name: 'Coliflor', cal: 25, prot: 1.9, carb: 5, fat: 0.3 }
    ],
    fats: [
        { name: 'Aguacate', cal: 160, prot: 2, carb: 9, fat: 15 },
        { name: 'Aceite de Oliva', cal: 884, prot: 0, carb: 0, fat: 100 },
        { name: 'Nueces', cal: 654, prot: 15, carb: 14, fat: 65 }
    ],
    drinks: ['Agua con limón', 'Té verde sin azúcar', 'Infusión de manzanilla'],
    snacks: [
        { name: 'Manzana + 10 nueces', cal: 150, prot: 2, carb: 22, fat: 7 },
        { name: 'Yogur griego sin azúcar', cal: 120, prot: 10, carb: 6, fat: 6 },
        { name: 'Barrita de quinoa', cal: 100, prot: 3, carb: 18, fat: 2 }
    ]
};

const Utils = {
    getById: (id) => document.getElementById(id),
    showElement: (el) => { const elem = typeof el === 'string' ? Utils.getById(el) : el; if (elem) elem.classList.remove('hidden'); },
    hideElement: (el) => { const elem = typeof el === 'string' ? Utils.getById(el) : el; if (elem) elem.classList.add('hidden'); },
    format: (num, dec = 1) => Number(num).toFixed(dec),
    scrollTo: (id) => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth' }); },
    showToast: (msg, type = 'success') => {
        const t = document.createElement('div');
        t.className = `toast toast-${type}`;
        t.textContent = msg;
        t.style.cssText = `position:fixed; bottom:20px; right:20px; padding:16px 24px; border-radius:12px; color:#fff; z-index:9999; background:${type==='success'?'#10B981':'#EF4444'}; box-shadow:0 4px 12px rgba(0,0,0,0.15); font-weight:500;`;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 3000);
    },
    updateField: (id, value) => { const el = Utils.getById(id); if (el) el.textContent = value; }
};

const Calculations = {
    calculateBMI: (w, h) => {
        const bmi = w / ((h / 100) ** 2);
        let cat = bmi < 18.5 ? 'Bajo peso' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Sobrepeso' : 'Obesidad';
        return { value: Utils.format(bmi, 1), classification: cat };
    },
    calculateBMR: (w, h, age, sex) => {
        return sex === 'masculino' ? (10 * w) + (6.25 * h) - (5 * age) + 5 : (10 * w) + (6.25 * h) - (5 * age) - 161;
    },
    maintenanceCalories: (w, h, age, sex, activity) => {
        const factors = { sedentario: 1.2, ligero: 1.375, moderado: 1.55, intenso: 1.725 };
        return Math.round(Calculations.calculateBMR(w, h, age, sex) * (factors[activity] || 1.2));
    },
    adjustByGoal: (maint, goal) => {
        const adj = { mantener: 0, perder: -500, ganar: 300 };
        return Math.max(1200, maint + (adj[goal] || 0));
    },
    getMacrosFromTarget: (targetCal) => {
        const proteinCal = targetCal * 0.25;
        const carbCal = targetCal * 0.45;
        const fatCal = targetCal * 0.30;
        return { protein: Math.round(proteinCal / 4), carbs: Math.round(carbCal / 4), fat: Math.round(fatCal / 9) };
    },
    getFiberRecommendation: (targetCal) => Math.round(targetCal / 1000 * 14) + 20,
    getWaterRecommendation: (weight, activityLevel) => {
        const base = weight * 35;
        const act = { sedentario: 0, ligero: 200, moderado: 400, intenso: 700 };
        return Math.round(base + (act[activityLevel] || 0));
    }
};

const MenuGenerator = {
    dist: { breakfast: 0.25, midMorning: 0.10, lunch: 0.35, afternoon: 0.10, dinner: 0.20 },

    buildMealWithMacros: (targetCal) => {
        const p = nutritionalDB.proteins[Math.floor(Math.random() * nutritionalDB.proteins.length)];
        const c = nutritionalDB.carbs[Math.floor(Math.random() * nutritionalDB.carbs.length)];
        const v = nutritionalDB.vegetables[Math.floor(Math.random() * nutritionalDB.vegetables.length)];
        const f = nutritionalDB.fats[Math.floor(Math.random() * nutritionalDB.fats.length)];
        
        let baseCal = p.cal + c.cal + v.cal + (f.cal * 0.1);
        let scale = targetCal / baseCal;
        scale = Math.min(2, Math.max(0.5, scale));
        
        const amountProtein = 100 * scale;
        const amountCarbs = 100 * scale;
        const amountVeg = 200 * scale;
        const amountFat = 10 * scale;
        
        const calTotal = (p.cal * amountProtein/100) + (c.cal * amountCarbs/100) + (v.cal * amountVeg/100) + (f.cal * amountFat/100);
        const protTotal = (p.prot * amountProtein/100) + (c.prot * amountCarbs/100) + (v.prot * amountVeg/100) + (f.prot * amountFat/100);
        const carbTotal = (p.carb * amountProtein/100) + (c.carb * amountCarbs/100) + (v.carb * amountVeg/100) + (f.carb * amountFat/100);
        const fatTotal = (p.fat * amountProtein/100) + (c.fat * amountCarbs/100) + (v.fat * amountVeg/100) + (f.fat * amountFat/100);
        
        const foods = [
            { name: `${p.name} (${Utils.format(amountProtein)}g)`, cal: p.cal * amountProtein/100, prot: p.prot * amountProtein/100, carb: p.carb * amountProtein/100, fat: p.fat * amountProtein/100 },
            { name: `${c.name} (${Utils.format(amountCarbs)}g)`, cal: c.cal * amountCarbs/100, prot: c.prot * amountCarbs/100, carb: c.carb * amountCarbs/100, fat: c.fat * amountCarbs/100 },
            { name: `${v.name} (${Utils.format(amountVeg)}g)`, cal: v.cal * amountVeg/100, prot: v.prot * amountVeg/100, carb: v.carb * amountVeg/100, fat: v.fat * amountVeg/100 },
            { name: `${f.name} (${Utils.format(amountFat)}g)`, cal: f.cal * amountFat/100, prot: f.prot * amountFat/100, carb: f.carb * amountFat/100, fat: f.fat * amountFat/100 }
        ];
        
        return { foods, totalCal: calTotal, totalProt: protTotal, totalCarb: carbTotal, totalFat: fatTotal };
    },

    generatePlan: (targetCal) => {
        const plan = {};
        for (let meal of ['breakfast', 'lunch', 'dinner']) {
            const mealCal = targetCal * MenuGenerator.dist[meal];
            plan[meal] = MenuGenerator.buildMealWithMacros(mealCal);
        }
        const snack1 = nutritionalDB.snacks[Math.floor(Math.random() * nutritionalDB.snacks.length)];
        const snack2 = nutritionalDB.snacks[Math.floor(Math.random() * nutritionalDB.snacks.length)];
        plan.midMorning = { totalCal: snack1.cal, totalProt: snack1.prot, totalCarb: snack1.carb, totalFat: snack1.fat, name: snack1.name };
        plan.afternoon = { totalCal: snack2.cal, totalProt: snack2.prot, totalCarb: snack2.carb, totalFat: snack2.fat, name: snack2.name };
        plan.drink = nutritionalDB.drinks[Math.floor(Math.random() * nutritionalDB.drinks.length)];
        return plan;
    }
};

const Intelligence = {
    getRecs: (data, bmi, targetCal, macros, fiber, water, activityLevel) => {
        const r = [];
        if (data.diabetesType === 'tipo1') r.push("🔹 Diabetes Tipo 1: Realiza conteo exacto de carbohidratos para ajustar la insulina.");
        else r.push("🔹 Diabetes Tipo 2: Prioriza ejercicio aeróbico y reduce alimentos ultraprocesados.");
        if (bmi.classification === 'Obesidad') r.push("⚠️ Control de peso: Inicia el día con agua tibia y fibra. Reduce porciones en un 10%.");
        else if (bmi.classification === 'Sobrepeso') r.push("⚖️ Sobrepeso: Incorpora caminatas postprandiales de 15 minutos.");
        else if (bmi.classification === 'Bajo peso') r.push("🍽️ Bajo peso: Aumenta la frecuencia de comidas y añade grasas saludables.");
        if (activityLevel === 'sedentario') r.push("🏃 Sedentarismo: Camina 10 minutos después de cada comida principal.");
        r.push(`💧 Hidratación: Bebe al menos ${water} ml de agua al día.`);
        r.push(`🌾 Fibra: Consume ${fiber}g de fibra (legumbres, verduras, frutas con cáscara).`);
        r.push(`📊 Distribución de macros: ${macros.protein}g proteína, ${macros.carbs}g carbohidratos, ${macros.fat}g grasas.`);
        return r;
    },
    getRiskLevelAndControls: (bmi, activity, diabetesType, targetCal, waterActual) => {
        let risk = 'Bajo';
        if (bmi.classification === 'Obesidad') risk = 'Alto';
        else if (bmi.classification === 'Sobrepeso') risk = 'Moderado';
        if (activity === 'sedentario' && risk !== 'Alto') risk = 'Moderado';
        const glycemic = (diabetesType === 'tipo1') ? 'Estricto monitoreo' : 'Control con dieta y ejercicio';
        const carbsControl = (targetCal > 2000) ? 'Moderado' : 'Controlado';
        const weightControl = (bmi.classification === 'Normal') ? 'Estable' : 'Requiere ajuste';
        const hydrationLevel = (waterActual >= 2000) ? 'Óptimo' : 'Mejorable';
        return { risk, glycemic, carbsControl, weightControl, hydrationLevel };
    },
    // Evaluación mejorada para 8 preguntas
    evaluate: (formData) => {
        // Respuestas correctas según el formulario HTML actual
        const correctAnswers = {
            q1: 'correcto',
            q2: 'correcto',
            q3: 'correcto',
            q4: 'correcto',
            q5: 'correcto',
            q6: 'correcto',
            q7: 'correcto',
            q8: 'correcto'
        };
        
        const explanations = {
            q1: 'El índice glucémico mide la velocidad a la que un alimento eleva la glucosa en sangre, no la cantidad total de carbohidratos ni el contenido de fibra.',
            q2: 'Las lentejas cocidas tienen IG bajo debido a su alto contenido en fibra y proteína, a diferencia del pan blanco y arroz blanco que tienen IG alto.',
            q3: 'La ecuación Mifflin-St Jeor utiliza edad, sexo, peso y altura; el nivel de glucosa en sangre no influye en el metabolismo basal calculado.',
            q4: 'La recomendación estándar es 35 ml por kg de peso para mantener una hidratación adecuada, especialmente en diabetes para proteger la función renal.',
            q5: 'La Asociación Americana de Diabetes (ADA) recomienda una distribución de 45% carbohidratos, 25% proteínas y 30% grasas para un control glucémico óptimo.',
            q6: 'La fibra soluble ayuda a controlar la glucosa al retardar la absorción de carbohidratos y reduce el colesterol; se encuentra en vegetales, legumbres y cereales integrales.',
            q7: 'El método del plato (½ verduras, ¼ proteína, ¼ carbohidratos complejos) es una herramienta visual efectiva para controlar porciones y mejorar la glucosa postprandial.',
            q8: 'El objetivo principal es educar y empoderar al paciente para que tome decisiones informadas sobre su alimentación, no eliminar carbohidratos ni sustituir medicación.'
        };
        
        let totalCorrect = 0;
        const totalQuestions = 8;
        const feedbackList = [];
        
        for (let i = 1; i <= totalQuestions; i++) {
            const answer = formData.get(`q${i}`);
            const isCorrect = (answer === correctAnswers[`q${i}`]);
            if (isCorrect) {
                totalCorrect++;
                feedbackList.push(`✅ Pregunta ${i}: Correcta. ${explanations[`q${i}`]}`);
            } else {
                feedbackList.push(`❌ Pregunta ${i}: Incorrecta. ${explanations[`q${i}`]}`);
            }
        }
        
        const scorePercent = Math.round((totalCorrect / totalQuestions) * 100);
        let level = '';
        if (scorePercent >= 90) level = 'Excelente';
        else if (scorePercent >= 70) level = 'Aceptable';
        else if (scorePercent >= 50) level = 'En proceso';
        else level = 'Requiere refuerzo';
        
        return {
            score: scorePercent,
            feedback: feedbackList,
            points: totalCorrect,
            percent: scorePercent,
            level: level
        };
    }
};

const History = {
    save: (entry) => {
        let h = JSON.parse(localStorage.getItem('dia_hist') || '[]');
        h.unshift({ ...entry, date: new Date().toLocaleDateString() });
        localStorage.setItem('dia_hist', JSON.stringify(h.slice(0, 30)));
    },
    render: () => {
        const h = JSON.parse(localStorage.getItem('dia_hist') || '[]');
        const body = Utils.getById('historyTableBody');
        if (body) body.innerHTML = h.map(e => `<tr><td>${e.date}</td><td>${e.name}</td><td>${e.bmi}</td><td>${e.cal}</td><td>${e.prot || '-'}</td><td>${e.carb || '-'}</td><td>${e.fat || '-'}</td><td>${e.diabetesType}</td></tr>`).join('');
        const noMsg = Utils.getById('noHistoryMessage');
        if (noMsg) noMsg.style.display = h.length ? 'none' : 'block';
        const imcs = h.map(e => e.bmi).join(', ');
        const cals = h.map(e => e.cal).join(', ');
        const macros = h.map(e => `${e.prot||0}/${e.carb||0}/${e.fat||0}`).join('; ');
        const types = [...new Set(h.map(e => e.diabetesType))].join(', ');
        Utils.updateField('historyIMCList', imcs || '--');
        Utils.updateField('historyCalList', cals || '--');
        Utils.updateField('historyMacroList', macros || '--');
        Utils.updateField('historyDiabetesList', types || '--');
    }
};

function updateAlerts(bmi, activityLevel, diabetesType) {
    const alerts = ['lowWeight', 'overweight', 'obesity', 'sedentary', 'metabolicRisk'].map(id => Utils.getById(`alert${id.charAt(0).toUpperCase() + id.slice(1)}`));
    alerts.forEach(a => { if (a) a.classList.add('hidden'); });
    if (bmi.classification === 'Bajo peso' && Utils.getById('alertLowWeight')) Utils.getById('alertLowWeight').classList.remove('hidden');
    if (bmi.classification === 'Sobrepeso' && Utils.getById('alertOverweight')) Utils.getById('alertOverweight').classList.remove('hidden');
    if (bmi.classification === 'Obesidad' && Utils.getById('alertObesity')) Utils.getById('alertObesity').classList.remove('hidden');
    if (activityLevel === 'sedentario' && Utils.getById('alertSedentary')) Utils.getById('alertSedentary').classList.remove('hidden');
    if ((diabetesType === 'tipo2' && bmi.classification !== 'Normal') && Utils.getById('alertMetabolicRisk')) Utils.getById('alertMetabolicRisk').classList.remove('hidden');
}

function clearForm() { document.getElementById('patientForm').reset(); Utils.showToast('Formulario limpiado'); }
function saveCurrentPlan() {
    const name = Utils.getById('fullName').value, diabetesType = Utils.getById('diabetesType').value, bmi = Utils.getById('imcValue').textContent, cal = Utils.getById('targetCalories').textContent, prot = Utils.getById('totalProtein').textContent, carb = Utils.getById('totalCarbs').textContent, fat = Utils.getById('totalFat').textContent;
    if (!name || !diabetesType || bmi === '--') { Utils.showToast('Primero genera un plan válido', 'error'); return; }
    History.save({ name, diabetesType, bmi, cal, prot, carb, fat });
    Utils.showToast('Plan guardado en historial');
}

function generatePlan(event) {
    event.preventDefault();
    const data = {
        fullName: Utils.getById('fullName').value, age: parseInt(Utils.getById('age').value), sex: Utils.getById('sex').value,
        weight: parseFloat(Utils.getById('weight').value), height: parseFloat(Utils.getById('height').value),
        diabetesType: Utils.getById('diabetesType').value, activityLevel: Utils.getById('activityLevel').value, goal: Utils.getById('nutritionGoal').value
    };
    if (!data.fullName || !data.age || !data.sex || !data.weight || !data.height || !data.diabetesType || !data.activityLevel || !data.goal) {
        Utils.showToast('Completa todos los campos', 'error'); return;
    }
    const bmi = Calculations.calculateBMI(data.weight, data.height);
    const maint = Calculations.maintenanceCalories(data.weight, data.height, data.age, data.sex, data.activityLevel);
    const target = Calculations.adjustByGoal(maint, data.goal);
    const macros = Calculations.getMacrosFromTarget(target);
    const fiber = Calculations.getFiberRecommendation(target);
    const water = Calculations.getWaterRecommendation(data.weight, data.activityLevel);
    const plan = MenuGenerator.generatePlan(target);
    
    Utils.updateField('displayName', data.fullName);
    Utils.updateField('displayDiabetesType', data.diabetesType === 'tipo1' ? 'Tipo 1' : 'Tipo 2');
    Utils.updateField('imcValue', bmi.value);
    Utils.updateField('imcClassification', bmi.classification);
    Utils.updateField('maintenanceCalories', maint);
    Utils.updateField('targetCalories', target);
    Utils.updateField('totalProtein', macros.protein);
    Utils.updateField('totalCarbs', macros.carbs);
    Utils.updateField('totalFat', macros.fat);
    Utils.updateField('fiberRecommend', fiber);
    Utils.updateField('waterRecommend', water);
    Utils.updateField('dashboardNutritionGoal', data.goal === 'mantener' ? 'Mantener peso' : data.goal === 'perder' ? 'Perder peso' : 'Ganar peso');
    Utils.updateField('nutritionalStatus', bmi.classification === 'Normal' ? 'Óptimo' : bmi.classification === 'Sobrepeso' ? 'Requiere control' : bmi.classification === 'Obesidad' ? 'Riesgo alto' : 'Bajo peso');
    
    Utils.updateField('breakfastCal', Math.round(plan.breakfast.totalCal));
    Utils.updateField('breakfastProt', Utils.format(plan.breakfast.totalProt));
    Utils.updateField('breakfastCarbs', Utils.format(plan.breakfast.totalCarb));
    Utils.updateField('breakfastFat', Utils.format(plan.breakfast.totalFat));
    document.getElementById('breakfastFoods').innerHTML = plan.breakfast.foods.map(f => `<li>${f.name}</li>`).join('');
    
    Utils.updateField('midMorningSnack', plan.midMorning.name);
    Utils.updateField('midMorningPortion', '1 porción');
    Utils.updateField('midMorningCal', plan.midMorning.totalCal);
    
    Utils.updateField('lunchProtein', plan.lunch.foods[0].name.split(' (')[0]);
    Utils.updateField('lunchComplexCarbs', plan.lunch.foods[1].name.split(' (')[0]);
    Utils.updateField('lunchVeggies', plan.lunch.foods[2].name.split(' (')[0]);
    Utils.updateField('lunchDrink', plan.drink);
    Utils.updateField('lunchCal', Math.round(plan.lunch.totalCal));
    Utils.updateField('lunchProt', Utils.format(plan.lunch.totalProt));
    Utils.updateField('lunchCarbs', Utils.format(plan.lunch.totalCarb));
    Utils.updateField('lunchFat', Utils.format(plan.lunch.totalFat));
    
    Utils.updateField('snackName', plan.afternoon.name);
    Utils.updateField('snackCal', plan.afternoon.totalCal);
    
    Utils.updateField('dinnerCal', Math.round(plan.dinner.totalCal));
    Utils.updateField('dinnerProt', Utils.format(plan.dinner.totalProt));
    Utils.updateField('dinnerCarbs', Utils.format(plan.dinner.totalCarb));
    Utils.updateField('dinnerFat', Utils.format(plan.dinner.totalFat));
    document.getElementById('dinnerFoods').innerHTML = plan.dinner.foods.map(f => `<li>${f.name}</li>`).join('');
    
    const totalCal = plan.breakfast.totalCal + plan.midMorning.totalCal + plan.lunch.totalCal + plan.afternoon.totalCal + plan.dinner.totalCal;
    const totalProt = plan.breakfast.totalProt + plan.midMorning.totalProt + plan.lunch.totalProt + plan.afternoon.totalProt + plan.dinner.totalProt;
    const totalCarb = plan.breakfast.totalCarb + plan.midMorning.totalCarb + plan.lunch.totalCarb + plan.afternoon.totalCarb + plan.dinner.totalCarb;
    const totalFat = plan.breakfast.totalFat + plan.midMorning.totalFat + plan.lunch.totalFat + plan.afternoon.totalFat + plan.dinner.totalFat;
    Utils.updateField('totalDailyCal', Math.round(totalCal));
    Utils.updateField('totalDailyProt', Utils.format(totalProt));
    Utils.updateField('totalDailyCarbs', Utils.format(totalCarb));
    Utils.updateField('totalDailyFat', Utils.format(totalFat));
    Utils.updateField('totalDailyFiber', fiber);
    Utils.updateField('totalDailyWater', water);
    
    const riskData = Intelligence.getRiskLevelAndControls(bmi, data.activityLevel, data.diabetesType, target, water);
    Utils.updateField('riskLevel', riskData.risk);
    Utils.updateField('glycemicControl', riskData.glycemic);
    Utils.updateField('carbsControl', riskData.carbsControl);
    Utils.updateField('weightControl', riskData.weightControl);
    Utils.updateField('hydrationLevel', riskData.hydrationLevel);
    const recommendations = Intelligence.getRecs(data, bmi, target, macros, fiber, water, data.activityLevel);
    document.getElementById('recommendationsList').innerHTML = recommendations.map(r => `<li>${r}</li>`).join('');
    
    updateAlerts(bmi, data.activityLevel, data.diabetesType);
    Utils.showToast(`Plan generado para ${data.fullName}`);
}

document.addEventListener('DOMContentLoaded', () => {
    const yearSpan = Utils.getById('currentYear');
    if (yearSpan) yearSpan.textContent = new Date().getFullYear();
    document.getElementById('patientForm').addEventListener('submit', generatePlan);
    document.getElementById('clearFormBtn').addEventListener('click', clearForm);
    document.getElementById('savePlanBtn').addEventListener('click', saveCurrentPlan);
    document.getElementById('viewHistoryBtn').addEventListener('click', () => History.render());
    document.getElementById('deleteHistoryBtn').addEventListener('click', () => { localStorage.removeItem('dia_hist'); History.render(); Utils.showToast('Historial eliminado', 'error'); });
    document.getElementById('startEvaluationBtn').addEventListener('click', () => Utils.scrollTo('patientSection'));
    
    document.getElementById('evaluationForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const result = Intelligence.evaluate(new FormData(e.target));
        Utils.updateField('evaluationScore', `${result.score}%`);
        Utils.updateField('evalPoints', result.points);
        Utils.updateField('evalPercent', result.percent);
        Utils.updateField('learningLevel', result.level);
        document.getElementById('evaluationFeedback').innerHTML = result.feedback.map(f => `<p>${f}</p>`).join('');
        document.getElementById('progressBar').style.width = `${result.score}%`;
        Utils.showElement('evaluationResult');
        Utils.showToast(`Evaluación completada: ${result.score}%`);
    });
    
    History.render();
});