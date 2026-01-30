
import { Card, CardContent } from '@/components/ui/card';
import { Star, Quote, Sparkles } from 'lucide-react';

const TestimonialsSection = () => {
  const testimonials = [
    {
      name: "Sarah Chen",
      role: "VP of Business Development",
      company: "TechVenture Solutions",
      content: "This AI platform has completely revolutionized our RFP process. We've gone from spending weeks on proposals to delivering high-quality responses in just days. Our win rate has increased by 40%!",
      rating: 5,
      avatar: "SC",
      gradient: "from-purple-500 to-pink-500"
    },
    {
      name: "Marcus Rodriguez",
      role: "Proposal Manager",
      company: "Global Consulting Group",
      content: "The intelligent question extraction is phenomenal. It catches nuances that we used to miss manually. The AI suggestions have elevated the quality of our proposals to a whole new level.",
      rating: 5,
      avatar: "MR",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      name: "Emily Watson",
      role: "CEO",
      company: "Innovation Partners",
      content: "ROI was immediate. In our first month, we secured three major contracts that we attribute directly to the improved quality and speed of our proposals. This tool pays for itself many times over.",
      rating: 5,
      avatar: "EW",
      gradient: "from-green-500 to-teal-500"
    },
    {
      name: "David Kim",
      role: "Director of Sales",
      company: "Strategic Solutions Inc",
      content: "The profile memory feature is a game-changer. Our responses are now consistent, comprehensive, and compelling across all proposals. It's like having a genius assistant that never forgets.",
      rating: 5,
      avatar: "DK",
      gradient: "from-orange-500 to-red-500"
    },
    {
      name: "Lisa Thompson",
      role: "Business Development Lead",
      company: "NextGen Enterprises",
      content: "We've processed over 200 RFPs with this platform and the accuracy is astounding. It's not just faster - it's smarter. Our proposals now stand out in ways they never did before.",
      rating: 5,
      avatar: "LT",
      gradient: "from-pink-500 to-purple-500"
    },
    {
      name: "James Foster",
      role: "Operations Manager",
      company: "Premier Consulting",
      content: "The analytics and insights have transformed how we approach RFPs. We can predict success rates and optimize our strategy before we even start writing. It's like having a crystal ball.",
      rating: 5,
      avatar: "JF",
      gradient: "from-cyan-500 to-blue-500"
    }
  ];

  return (
    <section className="py-32 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 gradient-bg"></div>
      <div className="absolute top-40 left-20 w-72 h-72 bg-primary/10 rounded-full blur-3xl floating-effect"></div>
      <div className="absolute bottom-40 right-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl floating-effect animate-delay-400"></div>
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-20">
          <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 mb-8 border border-white/20">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">Success Stories</span>
          </div>
          
          <h2 className="text-4xl md:text-6xl font-bold mb-6">
            <span className="text-gradient">Transforming</span> Businesses Worldwide
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Join thousands of companies who have revolutionized their RFP process and achieved unprecedented success rates.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <Card 
              key={index} 
              className={`group relative overflow-hidden border-0 bg-white/40 backdrop-blur-md hover-scale card-glow transition-all duration-500 animate-fade-in-up`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <CardContent className="p-8 relative z-10">
                {/* Quote Icon */}
                <div className="absolute top-6 right-6">
                  <Quote className="h-8 w-8 text-primary/20" />
                </div>
                
                {/* Rating */}
                <div className="flex items-center mb-6">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                
                {/* Content */}
                <p className="text-gray-700 mb-8 leading-relaxed font-medium">
                  "{testimonial.content}"
                </p>
                
                {/* Author */}
                <div className="flex items-center">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-r ${testimonial.gradient} flex items-center justify-center text-white font-bold mr-4`}>
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="font-bold text-gray-900">{testimonial.name}</div>
                    <div className="text-sm text-gray-600">{testimonial.role}</div>
                    <div className="text-sm text-primary font-medium">{testimonial.company}</div>
                  </div>
                </div>
              </CardContent>
              
              {/* Hover Glow */}
              <div className={`absolute inset-0 bg-gradient-to-r ${testimonial.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
