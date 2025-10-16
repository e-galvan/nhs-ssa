// Student Analytics Dashboard - Main JavaScript
class StudentAnalyticsDashboard {
    constructor() {
        this.students = [];
        this.questions = [];
        this.questionPerformance = [];
        this.classSummary = {};
        this.currentFilters = {
            categories: ['SIN', 'EMI', 'DEO'],
            scoreMin: 0,
            scoreMax: 100,
            difficulty: 'all'
        };
        this.charts = {};
        
        this.init();
    }

    async init() {
        try {
            await this.loadData();
            this.initializeCharts();
            this.setupEventListeners();
            this.animateElements();
        } catch (error) {
            console.error('Failed to initialize dashboard:', error);
        }
    }

    async loadData() {
        try {
            // Check for filtered data first (from teacher filter)
            const filteredStudents = localStorage.getItem('filteredStudents');
            const filteredClassSummary = localStorage.getItem('filteredClassSummary');
            
            if (filteredStudents && filteredClassSummary) {
                // Use filtered data
                this.students = JSON.parse(filteredStudents);
                this.classSummary = JSON.parse(filteredClassSummary);
                
                // Clear filtered data for next use
                localStorage.removeItem('filteredStudents');
                localStorage.removeItem('filteredClassSummary');
                
                console.log('Filtered data loaded successfully:', {
                    students: this.students.length,
                    questions: this.classSummary.total_questions
                });
            }
            // Check for imported data
            else if (localStorage.getItem('importedStudents') && localStorage.getItem('importedQuestions')) {
                this.loadImportedData();
            } else {
                // Load default data
                await this.loadDefaultData();
            }
        } catch (error) {
            console.error('Error loading data:', error);
            // Use fallback data
            this.loadFallbackData();
        }
    }

    loadImportedData() {
        this.students = JSON.parse(localStorage.getItem('importedStudents'));
        this.questions = JSON.parse(localStorage.getItem('importedQuestions'));
        this.questionPerformance = JSON.parse(localStorage.getItem('importedQuestionPerformance'));
        this.classSummary = JSON.parse(localStorage.getItem('importedClassSummary'));
        
        console.log('Imported data loaded successfully:', {
            students: this.students.length,
            questions: this.questions.length,
            performance: this.questionPerformance.length
        });
        
        // Show import notification
        this.showImportNotification();
    }

    async loadDefaultData() {
        const [studentsRes, questionsRes, performanceRes, summaryRes] = await Promise.all([
            fetch('students.json'),
            fetch('questions.json'),
            fetch('question_performance.json'),
            fetch('class_summary.json')
        ]);

        this.students = await studentsRes.json();
        this.questions = await questionsRes.json();
        this.questionPerformance = await performanceRes.json();
        this.classSummary = await summaryRes.json();

        console.log('Default data loaded successfully:', {
            students: this.students.length,
            questions: this.questions.length,
            performance: this.questionPerformance.length
        });
    }

    loadFallbackData() {
        // Fallback data in case JSON files aren't available
        this.students = [];
        this.questions = [];
        this.questionPerformance = [];
        this.classSummary = {
            total_students: 100,
            total_questions: 40,
            class_average: 68.5,
            category_averages: { SIN: 66.4, EMI: 70.6, DEO: 68.4 }
        };
    }

    initializeCharts() {
        this.initRadarChart();
        this.initDistributionChart();
        this.initCategoryBars();
        this.initQuestionHeatmap();
    }

    initRadarChart() {
        const chartDom = document.getElementById('radar-chart');
        if (!chartDom) return;

        this.charts.radar = echarts.init(chartDom);
        
        const categoryData = this.getCategoryAverages();
        
        const option = {
            tooltip: {
                trigger: 'item',
                formatter: function(params) {
                    return `${params.name}: ${params.value}%`;
                }
            },
            radar: {
                indicator: [
                    { name: 'SIN', max: 100 },
                    { name: 'EMI', max: 100 },
                    { name: 'DEO', max: 100 }
                ],
                radius: '70%',
                axisName: {
                    color: '#374151',
                    fontSize: 14,
                    fontWeight: 500
                },
                splitLine: {
                    lineStyle: {
                        color: '#E5E7EB'
                    }
                },
                axisLine: {
                    lineStyle: {
                        color: '#D1D5DB'
                    }
                }
            },
            series: [{
                name: 'Category Performance',
                type: 'radar',
                data: [{
                    value: [categoryData.SIN, categoryData.EMI, categoryData.DEO],
                    name: 'Class Average',
                    areaStyle: {
                        color: 'rgba(37, 99, 235, 0.2)'
                    },
                    lineStyle: {
                        color: '#2563EB',
                        width: 2
                    },
                    itemStyle: {
                        color: '#2563EB'
                    }
                }]
            }]
        };

        this.charts.radar.setOption(option);
    }

    initDistributionChart() {
        const chartDom = document.getElementById('distribution-chart');
        if (!chartDom) return;

        this.charts.distribution = echarts.init(chartDom);
        
        const distributionData = this.getScoreDistribution();
        
        const option = {
            tooltip: {
                trigger: 'axis',
                formatter: function(params) {
                    return `Score Range: ${params[0].name}<br/>Students: ${params[0].value}`;
                }
            },
            xAxis: {
                type: 'category',
                data: distributionData.ranges,
                axisLabel: {
                    color: '#6B7280'
                },
                axisLine: {
                    lineStyle: {
                        color: '#E5E7EB'
                    }
                }
            },
            yAxis: {
                type: 'value',
                name: 'Number of Students',
                axisLabel: {
                    color: '#6B7280'
                },
                axisLine: {
                    lineStyle: {
                        color: '#E5E7EB'
                    }
                },
                splitLine: {
                    lineStyle: {
                        color: '#F3F4F6'
                    }
                }
            },
            series: [{
                data: distributionData.counts,
                type: 'bar',
                itemStyle: {
                    color: '#059669',
                    borderRadius: [4, 4, 0, 0]
                },
                emphasis: {
                    itemStyle: {
                        color: '#047857'
                    }
                }
            }]
        };

        this.charts.distribution.setOption(option);
    }

    initCategoryBars() {
        const chartDom = document.getElementById('category-bars');
        if (!chartDom) return;

        this.charts.categoryBars = echarts.init(chartDom);
        
        const categoryData = this.getCategoryAverages();
        
        const option = {
            tooltip: {
                trigger: 'axis',
                formatter: function(params) {
                    return `${params[0].name}: ${params[0].value}%`;
                }
            },
            xAxis: {
                type: 'category',
                data: ['SIN', 'EMI', 'DEO'],
                axisLabel: {
                    color: '#6B7280',
                    fontSize: 14,
                    fontWeight: 500
                },
                axisLine: {
                    lineStyle: {
                        color: '#E5E7EB'
                    }
                }
            },
            yAxis: {
                type: 'value',
                name: 'Average Score (%)',
                max: 100,
                axisLabel: {
                    color: '#6B7280',
                    formatter: '{value}%'
                },
                axisLine: {
                    lineStyle: {
                        color: '#E5E7EB'
                    }
                },
                splitLine: {
                    lineStyle: {
                        color: '#F3F4F6'
                    }
                }
            },
            series: [{
                data: [
                    { value: categoryData.SIN, itemStyle: { color: '#2563EB' } },
                    { value: categoryData.EMI, itemStyle: { color: '#059669' } },
                    { value: categoryData.DEO, itemStyle: { color: '#EA580C' } }
                ],
                type: 'bar',
                barWidth: '60%',
                itemStyle: {
                    borderRadius: [4, 4, 0, 0]
                },
                emphasis: {
                    itemStyle: {
                        shadowBlur: 10,
                        shadowColor: 'rgba(0, 0, 0, 0.3)'
                    }
                }
            }]
        };

        this.charts.categoryBars.setOption(option);
    }

    initQuestionHeatmap() {
        const chartDom = document.getElementById('question-heatmap');
        if (!chartDom) return;

        this.charts.heatmap = echarts.init(chartDom);
        
        const heatmapData = this.getQuestionHeatmapData();
        
        const option = {
            tooltip: {
                position: 'top',
                formatter: function(params) {
                    return `Question ${params.data[0]}<br/>Success Rate: ${params.data[2]}%<br/>Category: ${params.data[3]}`;
                }
            },
            grid: {
                height: '60%',
                top: '10%'
            },
            xAxis: {
                type: 'category',
                data: heatmapData.questions,
                splitArea: {
                    show: true
                },
                axisLabel: {
                    color: '#6B7280',
                    fontSize: 10
                }
            },
            yAxis: {
                type: 'category',
                data: ['Success Rate'],
                axisLabel: {
                    color: '#6B7280'
                },
                splitArea: {
                    show: true
                }
            },
            visualMap: {
                min: 0,
                max: 100,
                calculable: true,
                orient: 'horizontal',
                left: 'center',
                bottom: '5%',
                inRange: {
                    color: ['#FEE2E2', '#FECACA', '#FCA5A5', '#F87171', '#EF4444', '#DC2626', '#B91C1C', '#991B1B']
                }
            },
            series: [{
                name: 'Question Performance',
                type: 'heatmap',
                data: heatmapData.data,
                label: {
                    show: true,
                    formatter: '{c}%',
                    fontSize: 10
                },
                emphasis: {
                    itemStyle: {
                        shadowBlur: 10,
                        shadowColor: 'rgba(0, 0, 0, 0.5)'
                    }
                }
            }]
        };

        this.charts.heatmap.setOption(option);
    }

    getCategoryAverages() {
        if (this.classSummary.category_averages) {
            return this.classSummary.category_averages;
        }
        
        // Fallback calculation
        const categories = ['SIN', 'EMI', 'DEO'];
        const result = {};
        
        categories.forEach(category => {
            const scores = this.students.map(student => 
                student.category_scores[category] || 0
            );
            result[category] = scores.length > 0 ? 
                Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
        });
        
        return result;
    }

    getScoreDistribution() {
        const scores = this.students.map(student => student.overall_score);
        const ranges = ['0-20%', '21-40%', '41-60%', '61-80%', '81-100%'];
        const counts = [0, 0, 0, 0, 0];
        
        scores.forEach(score => {
            if (score <= 20) counts[0]++;
            else if (score <= 40) counts[1]++;
            else if (score <= 60) counts[2]++;
            else if (score <= 80) counts[3]++;
            else counts[4]++;
        });
        
        return { ranges, counts };
    }

    getQuestionHeatmapData() {
        const questions = this.questionPerformance.map(q => q.question_id);
        const data = this.questionPerformance.map(q => [
            q.question_id,
            0, // y-axis position (only one row)
            q.success_rate,
            q.category
        ]);
        
        return { questions, data };
    }

    setupEventListeners() {
        // Category filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const category = e.target.dataset.category;
                this.toggleCategoryFilter(category, e.target);
            });
        });

        // Score range sliders
        const scoreMin = document.getElementById('score-min');
        const scoreMax = document.getElementById('score-max');
        const scoreMinValue = document.getElementById('score-min-value');
        const scoreMaxValue = document.getElementById('score-max-value');

        if (scoreMin && scoreMax) {
            scoreMin.addEventListener('input', (e) => {
                this.currentFilters.scoreMin = parseInt(e.target.value);
                scoreMinValue.textContent = `${e.target.value}%`;
                this.updateCharts();
            });

            scoreMax.addEventListener('input', (e) => {
                this.currentFilters.scoreMax = parseInt(e.target.value);
                scoreMaxValue.textContent = `${e.target.value}%`;
                this.updateCharts();
            });
        }

        // Difficulty filter
        const difficultyFilter = document.getElementById('difficulty-filter');
        if (difficultyFilter) {
            difficultyFilter.addEventListener('change', (e) => {
                this.currentFilters.difficulty = e.target.value;
                this.updateCharts();
            });
        }

        // Window resize handler
        window.addEventListener('resize', () => {
            Object.values(this.charts).forEach(chart => {
                if (chart && chart.resize) {
                    chart.resize();
                }
            });
        });
    }

    toggleCategoryFilter(category, button) {
        const index = this.currentFilters.categories.indexOf(category);
        
        if (index > -1) {
            this.currentFilters.categories.splice(index, 1);
            button.classList.remove('filter-active');
        } else {
            this.currentFilters.categories.push(category);
            button.classList.add('filter-active');
        }
        
        this.updateCharts();
    }

    updateCharts() {
        // Update all charts based on current filters
        this.initRadarChart();
        this.initDistributionChart();
        this.initCategoryBars();
        this.initQuestionHeatmap();
    }

    showImportNotification() {
        // Create and show import notification
        const notification = document.createElement('div');
        notification.className = 'fixed top-4 right-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded z-50';
        notification.innerHTML = `
            <div class="flex items-center">
                <svg class="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
                </svg>
                <span>Imported data loaded successfully!</span>
                <button onclick="this.parentElement.parentElement.remove()" class="ml-4 text-green-700 hover:text-green-900">
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path>
                    </svg>
                </button>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    animateElements() {
        // Animate metric cards
        anime({
            targets: '.metric-card',
            translateY: [20, 0],
            opacity: [0, 1],
            delay: anime.stagger(100),
            duration: 600,
            easing: 'easeOutQuart'
        });

        // Animate chart containers
        anime({
            targets: '.chart-container',
            opacity: [0, 1],
            delay: anime.stagger(200, {start: 400}),
            duration: 800,
            easing: 'easeOutQuart'
        });

        // Animate title
        anime({
            targets: '#main-title',
            opacity: [0, 1],
            translateY: [-20, 0],
            duration: 800,
            easing: 'easeOutQuart'
        });
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new StudentAnalyticsDashboard();
});

// Utility functions for other pages
window.AnalyticsUtils = {
    formatPercentage: (value) => `${Math.round(value)}%`,
    
    getPerformanceColor: (score) => {
        if (score >= 80) return '#10B981'; // Green
        if (score >= 60) return '#F59E0B'; // Amber
        return '#EF4444'; // Red
    },
    
    getPerformanceLevel: (score) => {
        if (score >= 90) return 'Excellent';
        if (score >= 80) return 'Good';
        if (score >= 70) return 'Average';
        if (score >= 60) return 'Below Average';
        return 'Needs Improvement';
    }
};