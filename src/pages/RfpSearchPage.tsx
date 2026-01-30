import { useState, useEffect } from "react";
import { Search, ExternalLink, Download, Lock, ChevronLeft, ChevronRight, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";

interface SearchResult {
  title: string;
  link: string;
  snippet: string;
  displayLink: string;
}

interface GoogleSearchResponse {
  items?: SearchResult[];
  queries?: {
    nextPage?: Array<{ startIndex: number }>;
    previousPage?: Array<{ startIndex: number }>;
  };
}

export default function RfpSearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPrevPage, setHasPrevPage] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState<boolean | null>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const GOOGLE_API_KEY = "AIzaSyD9yUrjcdsLp0WrwutaCM19hM2fdlR3CIU";
  const SEARCH_ENGINE_ID = "c50bf8116464f4a16";
  const RESULTS_PER_PAGE = 10;

  useEffect(() => {
    checkSubscriptionStatus();
  }, []);

  const checkSubscriptionStatus = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setIsSubscribed(false);
        return;
      }

      const { data: subscriptionData } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", session.user.id)
        .eq("status", "active")
        .single();

      if (subscriptionData) {
        setIsSubscribed(true);
        setSubscription(subscriptionData);
      } else {
        setIsSubscribed(false);
      }
    } catch (error) {
      setIsSubscribed(false);
    }
  };

  const performSearch = async (query: string, startIndex: number = 1) => {
    if (!query.trim()) {
      toast({
        title: "Search Query Required",
        description: "Please enter a search term to find RFPs and tenders.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Refine search query to focus on RFP/Tender documents
      const refinedQuery = `(RFP OR RFQ OR RFI OR "request for proposal" OR Tender) filetype:pdf ${query}`;
      const url = `https://www.googleapis.com/customsearch/v1?q=${encodeURIComponent(refinedQuery)}&key=${GOOGLE_API_KEY}&cx=${SEARCH_ENGINE_ID}&start=${startIndex}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Search failed: ${response.status}`);
      }

      const data: GoogleSearchResponse = await response.json();
      
      // Filter results to only show PDFs or downloadable documents
      const filteredResults = (data.items || []).filter(item => 
        isPdfLink(item.link) || 
        item.link.includes('download') ||
        item.title.toLowerCase().includes('pdf') ||
        item.snippet.toLowerCase().includes('download')
      );
      
      setSearchResults(filteredResults);
      setHasNextPage(!!data.queries?.nextPage && currentPage < 2);
      setHasPrevPage(!!data.queries?.previousPage);
      
      if (filteredResults.length === 0) {
        toast({
          title: "No PDF Documents Found",
          description: "Try different keywords to find RFP/Tender PDFs.",
        });
      }
    } catch (error) {
      console.error("Search error:", error);
      toast({
        title: "Search Failed",
        description: "Unable to search RFPs. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    performSearch(searchQuery, 1);
  };

  const handleNextPage = () => {
    const nextPage = currentPage + 1;
    const startIndex = (nextPage - 1) * RESULTS_PER_PAGE + 1;
    setCurrentPage(nextPage);
    performSearch(searchQuery, startIndex);
  };

  const handlePrevPage = () => {
    const prevPage = currentPage - 1;
    const startIndex = (prevPage - 1) * RESULTS_PER_PAGE + 1;
    setCurrentPage(prevPage);
    performSearch(searchQuery, startIndex);
  };

  const isPdfLink = (url: string) => url.toLowerCase().endsWith('.pdf');

  if (isSubscribed === null) {
    return (
      <Layout>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Checking subscription status...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!isSubscribed) {
    return (
      <Layout>
        <div className="min-h-screen gradient-bg">
          <div className="container mx-auto px-4 py-8">
            <div className="max-w-2xl mx-auto text-center">
              <div className="mb-8 animate-fade-in-up">
                <div className="p-6 mb-6 premium-glow rounded-full w-32 h-32 mx-auto flex items-center justify-center bg-white/10 backdrop-blur-sm">
                  <Lock className="h-16 w-16 text-primary" />
                </div>
                <h1 className="text-4xl font-bold mb-4 text-gradient">RFP & Tender Search</h1>
                <p className="text-muted-foreground mb-6 text-lg">
                  Search through thousands of RFPs and tenders from government and private organizations worldwide.
                </p>
              </div>

              <Card className="border-0 shadow-xl backdrop-blur-sm card-gradient animate-fade-in-up animate-delay-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Lock className="h-6 w-6 text-primary" />
                    Premium Feature
                  </CardTitle>
                  <CardDescription className="text-base">
                    This feature is available to subscribers only. Upgrade your plan to access our comprehensive RFP search engine.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="text-sm text-muted-foreground">
                    <h4 className="font-semibold mb-4 text-lg text-foreground">What you'll get with a subscription:</h4>
                    <ul className="space-y-3 text-left">
                      <li className="flex items-center gap-3">
                        <Search className="h-4 w-4 text-primary" />
                        Search thousands of RFPs and tenders
                      </li>
                      <li className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary" />
                        Filter by industry, location, and deadline
                      </li>
                      <li className="flex items-center gap-3">
                        <Download className="h-4 w-4 text-primary" />
                        Direct links to tender documents
                      </li>
                      <li className="flex items-center gap-3">
                        <ExternalLink className="h-4 w-4 text-primary" />
                        Real-time updates on new opportunities
                      </li>
                    </ul>
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={() => navigate("/subscription")} className="flex-1 btn-premium">
                      View Plans
                    </Button>
                    <Button variant="outline" onClick={() => navigate("/login")} className="flex-1">
                      Log In
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen gradient-bg">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8 animate-fade-in-up">
            <div className="text-center mb-6">
              <h1 className="text-4xl font-bold mb-4 text-gradient">RFP & Tender Search</h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Search through thousands of RFPs and tenders from government and private organizations worldwide
              </p>
              {subscription && (
                <Badge variant="secondary" className="mt-4 premium-glow">
                  <span className="text-primary font-medium">{subscription.plan_name} Plan Active</span>
                </Badge>
              )}
            </div>
          </div>

          {/* Search Bar */}
          <Card className="mb-8 border-0 shadow-xl backdrop-blur-sm card-gradient animate-fade-in-up animate-delay-200">
            <CardContent className="pt-8 pb-8">
              <div className="flex gap-4 max-w-4xl mx-auto">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
                  <Input
                    type="text"
                    placeholder="Search RFPs or Tenders... (e.g., software development, construction, healthcare)"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                    className="text-base pl-12 h-12 bg-white/50 border-white/20 focus:bg-white/70 transition-all"
                  />
                </div>
                <Button 
                  onClick={handleSearch} 
                  disabled={isLoading}
                  className="px-8 h-12 btn-premium"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Search className="h-5 w-5" />
                  )}
                  Search
                </Button>
              </div>
              <p className="text-center text-sm text-muted-foreground mt-4">
                Searches are automatically filtered for RFP, RFQ, RFI, and Tender documents
              </p>
            </CardContent>
          </Card>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="space-y-6 animate-fade-in-up animate-delay-400">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-semibold text-gradient">
                  Search Results - Page {currentPage}
                </h2>
                <div className="flex items-center gap-4">
                  <Badge variant="outline" className="text-sm">
                    {searchResults.length} PDFs found
                  </Badge>
                  <p className="text-sm text-muted-foreground">
                    Max 2 pages available
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {searchResults.map((result, index) => (
                  <Card key={index} className="border-0 shadow-xl backdrop-blur-sm card-gradient hover-scale hover:card-glow transition-all duration-300">
                    <CardContent className="pt-6 pb-6">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <FileText className="h-4 w-4 text-primary" />
                              <Badge variant="secondary" className="text-xs">
                                {isPdfLink(result.link) ? "PDF Document" : "Document"}
                              </Badge>
                            </div>
                            <h3 className="font-semibold text-lg leading-tight mb-2">
                              <a 
                                href={result.link} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-primary hover:text-primary/80 transition-colors"
                              >
                                {result.title}
                              </a>
                            </h3>
                          </div>
                          <Button
                            size="sm"
                            variant={isPdfLink(result.link) ? "default" : "outline"}
                            className={isPdfLink(result.link) ? "btn-premium" : ""}
                            asChild
                          >
                            <a href={result.link} target="_blank" rel="noopener noreferrer">
                              {isPdfLink(result.link) ? (
                                <>
                                  <Download className="h-4 w-4 mr-2" />
                                  Download PDF
                                </>
                              ) : (
                                <>
                                  <ExternalLink className="h-4 w-4 mr-2" />
                                  Open Document
                                </>
                              )}
                            </a>
                          </Button>
                        </div>
                        
                        <p className="text-muted-foreground leading-relaxed">
                          {result.snippet}
                        </p>
                        
                        <div className="flex items-center justify-between pt-2 border-t border-white/20">
                          <div className="flex items-center gap-2">
                            <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium">
                              🌐 {result.displayLink}
                            </span>
                          </div>
                          {isPdfLink(result.link) && (
                            <Badge variant="outline" className="text-xs text-accent">
                              <Download className="h-3 w-3 mr-1" />
                              Ready to Download
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Pagination */}
              {(hasNextPage || hasPrevPage) && (
                <div className="flex justify-center gap-4 pt-8">
                  <Button
                    variant="outline"
                    onClick={handlePrevPage}
                    disabled={!hasPrevPage || isLoading}
                    className="bg-white/50 backdrop-blur-sm hover:bg-white/70 border-white/20"
                  >
                    <ChevronLeft className="h-4 w-4 mr-2" />
                    Previous
                  </Button>
                  <div className="flex items-center px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg">
                    <span className="text-sm font-medium">Page {currentPage} of 2</span>
                  </div>
                  <Button
                    variant="outline"
                    onClick={handleNextPage}
                    disabled={!hasNextPage || isLoading || currentPage >= 2}
                    className="bg-white/50 backdrop-blur-sm hover:bg-white/70 border-white/20"
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              )}
              
              {currentPage >= 2 && (
                <div className="text-center">
                  <Badge variant="outline" className="bg-white/20 backdrop-blur-sm">
                    Maximum 2 pages of results available
                  </Badge>
                </div>
              )}
            </div>
          )}

          {/* Empty State */}
          {!isLoading && searchResults.length === 0 && searchQuery && (
            <Card className="text-center py-16 border-0 shadow-xl backdrop-blur-sm card-gradient animate-fade-in-up">
              <CardContent>
                <div className="p-6 mb-6 rounded-full w-24 h-24 mx-auto flex items-center justify-center bg-white/10 backdrop-blur-sm">
                  <Search className="h-12 w-12 text-primary" />
                </div>
                <h3 className="text-2xl font-semibold mb-4 text-gradient">No PDF Documents Found</h3>
                <p className="text-muted-foreground text-lg max-w-md mx-auto">
                  Try different keywords or search terms to find RFP and tender PDFs. 
                  <br />
                  <span className="text-sm mt-2 block">Search is automatically filtered for proposal documents.</span>
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </Layout>
  );
}