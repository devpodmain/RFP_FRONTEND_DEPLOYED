
import { Card, CardContent } from '@/components/ui/card';
import { Upload, Brain, FileText, CheckCircle, ArrowRight, Sparkles } from 'lucide-react';

const ProcessSection = () => {
  const steps = [
    {
      step: "01",
      title: "Smart Upload",
      description: "Drop your RFP document and watch our AI instantly analyze its structure, complexity, and requirements.",
      icon: Upload,
      color: "from-purple-500 to-blue-500"
    },
    {
      step: "02", 
      title: "Neural Extraction",
      description: "Our advanced AI brain dissects every section, identifying questions, requirements, and evaluation criteria with surgical precision.",
      icon: Brain,
      color: "from-blue-500 to-cyan-500"
    },
    {
      step: "03",
      title: "Intelligent Response", 
      description: "Leverage your smart profile to auto-generate comprehensive, tailored responses that win more contracts.",
      icon: FileText,
      color: "from-cyan-500 to-green-500"
    },
    {
      step: "04",
      title: "Victory Delivery",
      description: "Export your polished, professional proposal ready to impress clients and secure new business.",
      icon: CheckCircle,
      color: "from-green-500 to-purple-500"
    }
  ];

  return (
    <section className="py-32 px-4 sm:px-6 lg:px-8 relative">
      {/* Background */}
      <div className="absolute inset-0 dark-gradient"></div>
      <div className="absolute inset-0 particles-bg opacity-30"></div>
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-20">
          <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 mb-8 border border-white/20">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-white">The Magic Process</span>
          </div>
          
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">
            Four Steps to <span className="text-gradient">RFP Mastery</span>
          </h2>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            From chaos to clarity in minutes. Our streamlined process transforms the most complex RFPs into manageable, winnable opportunities.
          </p>
        </div>

        <div className="relative">
          {/* Connection Lines */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent transform -translate-y-1/2"></div>
          
          <div className="grid lg:grid-cols-4 gap-8">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={index} className="relative group">
                  <Card className={`relative overflow-hidden border-0 bg-white/10 backdrop-blur-md hover-scale transition-all duration-500 animate-fade-in-up`}
                        style={{ animationDelay: `${index * 0.2}s` }}>
                    <CardContent className="p-8 text-center relative z-10">
                      {/* Step Number */}
                      <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r ${step.color} mb-6 relative`}>
                        <span className="text-2xl font-bold text-white">{step.step}</span>
                        <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 blur-xl group-hover:blur-2xl transition-all duration-300"></div>
                      </div>
                      
                      {/* Icon */}
                      <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-r ${step.color} mb-6 group-hover:scale-110 transition-transform duration-300`}>
                        <Icon className="h-8 w-8 text-white" />
                      </div>
                      
                      <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-primary transition-colors">
                        {step.title}
                      </h3>
                      
                      <p className="text-gray-300 leading-relaxed">
                        {step.description}
                      </p>
                    </CardContent>
                    
                    {/* Glow Effect */}
                    <div className={`absolute inset-0 bg-gradient-to-r ${step.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                  </Card>
                  
                  {/* Arrow */}
                  {index < steps.length - 1 && (
                    <div className="hidden lg:flex absolute top-1/2 -right-4 transform -translate-y-1/2 z-20">
                      <div className="w-8 h-8 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20">
                        <ArrowRight className="h-4 w-4 text-primary" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProcessSection;
