import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Mail, Send, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

interface FinalDocument {
  id: string;
  final_pdf_url: string;
  created_at: string;
  document_id: number;
}

interface SendRfpEmailProps {
  documentId?: string;
  documentName?: string;
}

const SendRfpEmail = ({ documentId, documentName }: SendRfpEmailProps) => {
  const [finalDocuments, setFinalDocuments] = useState<FinalDocument[]>([]);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientEmails, setRecipientEmails] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (!documentId) {
      loadFinalDocuments();
    } else {
      setSelectedDocumentId(documentId);
    }
    
    // Auto-populate user's email if available
    if (user?.email) {
      setRecipientEmail(user.email);
      setRecipientEmails(user.email);
    }
  }, [documentId, user?.email]);

  const loadFinalDocuments = async () => {
    try {
      const { data, error } = await supabase
        .from('final_documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFinalDocuments(data || []);
    } catch (error) {
      console.error('Error loading final documents:', error);
      toast({
        title: "Error",
        description: "Failed to load RFP documents",
        variant: "destructive",
      });
    }
  };

  const handleSendEmail = async () => {
    const emailsToSend = recipientEmails || recipientEmail;
    
    if (!emailsToSend.trim()) {
      toast({
        title: "Error",
        description: "Please enter at least one recipient email",
        variant: "destructive",
      });
      return;
    }

    const emailDocumentId = documentId || selectedDocumentId;
    let emailDocumentName = documentName;

    // If no direct document ID provided, use the selected one
    if (!emailDocumentId) {
      toast({
        title: "Error",
        description: "Please select an RFP document",
        variant: "destructive",
      });
      return;
    }

    // Get document name if not provided
    if (!emailDocumentName) {
      const selectedDoc = finalDocuments.find(doc => doc.id === emailDocumentId);
      emailDocumentName = selectedDoc ? `RFP-${selectedDoc.document_id}` : 'RFP Document';
    }

    setIsLoading(true);

    try {
      // Parse multiple emails (comma-separated)
      const emails = emailsToSend.split(',').map(email => email.trim()).filter(email => email);
      
      // Send to each email address
      const sendPromises = emails.map(email => 
        supabase.functions.invoke('send-rfp-email', {
          body: {
            recipientEmail: email,
            documentId: emailDocumentId,
            documentName: emailDocumentName || 'RFP Document'
          }
        })
      );

      const results = await Promise.all(sendPromises);
      
      // Check if any failed
      const failedEmails = results.filter(result => result.error).length;
      
      if (failedEmails === 0) {
        toast({
          title: "Success",
          description: `RFP sent successfully to ${emails.length} recipient${emails.length > 1 ? 's' : ''}`,
        });
      } else {
        toast({
          title: "Partial Success", 
          description: `RFP sent to ${emails.length - failedEmails} of ${emails.length} recipients`,
          variant: "destructive",
        });
      }

      setRecipientEmail(user?.email || '');
      setRecipientEmails(user?.email || '');
      setIsOpen(false);
    } catch (error) {
      console.error('Error sending email:', error);
      toast({
        title: "Error",
        description: "Failed to send email. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Mail className="h-4 w-4 mr-2" />
          Send Email
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send RFP by Email</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {!documentId && (
            <div className="space-y-2">
              <Label htmlFor="document-select">Select RFP Document</Label>
              <Select value={selectedDocumentId} onValueChange={setSelectedDocumentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose an RFP to send" />
                </SelectTrigger>
                <SelectContent>
                  {finalDocuments.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      RFP-{doc.document_id} ({new Date(doc.created_at).toLocaleDateString()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="recipient-emails">Recipient Email(s)</Label>
            <Input
              id="recipient-emails"
              type="email"
              placeholder="Enter email addresses (comma-separated for multiple)"
              value={recipientEmails}
              onChange={(e) => setRecipientEmails(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              Enter multiple emails separated by commas
            </p>
          </div>
          
          <Button 
            onClick={handleSendEmail} 
            disabled={isLoading || (!recipientEmails.trim() && !recipientEmail.trim())}
            className="w-full"
          >
            {isLoading ? (
              "Sending..."
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send RFP
                {recipientEmails.includes(',') && (
                  <Users className="h-4 w-4 ml-1" />
                )}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SendRfpEmail;