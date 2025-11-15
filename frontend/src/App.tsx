import { useState, useEffect } from 'react'
import axios from 'axios'

interface Email {
  id: string
  accountId: string
  messageId?: string
  subject: string
  from: string
  to: string[]
  date: string
  body: string
  folder: string
  category: string
  starred?: boolean  // Add starred property
}

type CategoryType = '' | 'Interested' | 'Meeting Booked' | 'Not Interested' | 'Spam' | 'Out of Office' | 'Uncategorized'

function App() {
  const [emails, setEmails] = useState<Email[]>([])
  const [allEmailsCount, setAllEmailsCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null)
  const [suggestedReply, setSuggestedReply] = useState('')
  const [loadingReply, setLoadingReply] = useState(false)
  const [activeFolder, setActiveFolder] = useState('all') // Add 'starred' as option
  const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set())
  const [showMoreOptions, setShowMoreOptions] = useState(false)
  const [replyContent, setReplyContent] = useState('')
  const [showSendButton, setShowSendButton] = useState(false)
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [accountFilter, setAccountFilter] = useState('account_1')
  const [folderFilter, setFolderFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<CategoryType>('')

  // Fetch total email count
  const fetchAllEmailsCount = async () => {
    try {
      const response = await axios.get('/api/emails/search')
      setAllEmailsCount(response.data.count || 0)
    } catch (err) {
      console.error('Failed to fetch total email count:', err)
      setAllEmailsCount(0)
    }
  }

  const fetchEmails = async () => {
    setLoading(true)
    setError('')
    try {
      const params: any = {}
      if (searchQuery) params.query = searchQuery
      if (accountFilter) params.accountId = accountFilter
      if (folderFilter && folderFilter !== 'sent') params.folder = folderFilter
      if (categoryFilter) params.category = categoryFilter

      const response = await axios.get('/api/emails/search', { params })
      
      // Filter emails based on active folder
      let filteredEmails = response.data.emails
      if (activeFolder === 'sent') {
        // For sent folder, filter by folder property
        filteredEmails = response.data.emails.filter((email: Email) => 
          email.folder === 'sent' || email.id.startsWith('sent_')
        )
      } else if (activeFolder === 'starred') {
        // For starred folder, filter by starred property
        filteredEmails = response.data.emails.filter((email: Email) => email.starred)
      } else if (activeFolder !== 'all') {
        // For other folders, filter by folder property
        filteredEmails = response.data.emails.filter((email: Email) => email.folder === activeFolder)
      }
      
      setEmails(filteredEmails)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch emails')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEmails()
    fetchAllEmailsCount() // Fetch total count on initial load
  }, [searchQuery, accountFilter, folderFilter, categoryFilter])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchEmails()
  }

  const getCategoryClass = (category: string) => {
    return `category-${category.toLowerCase().replace(/ /g, '-')}`
  }

  const getCategoryCount = (cat: CategoryType) => {
    if (!cat) return allEmailsCount // Use total count for "All" filter
    // For category counts, we need to fetch the count from the backend
    return emails.filter(e => e.category === cat).length
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60))
    
    if (diffHours < 24) return 'Today'
    if (diffHours < 48) return 'Yesterday'
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const toggleEmailSelection = (emailId: string) => {
    const newSelected = new Set(selectedEmails)
    if (newSelected.has(emailId)) {
      newSelected.delete(emailId)
    } else {
      newSelected.add(emailId)
    }
    setSelectedEmails(newSelected)
  }

  const handleSelectAll = () => {
    if (selectedEmails.size === emails.length) {
      setSelectedEmails(new Set())
    } else {
      setSelectedEmails(new Set(emails.map(e => e.id)))
    }
  }

  // Add star/unstar functionality
  const toggleStarEmail = async (emailId: string) => {
    try {
      // Update in the backend (this would be a real API call in production)
      console.log('Toggle star for email:', emailId)
      
      // Update the email in the list
      setEmails(prevEmails => 
        prevEmails.map(email => 
          email.id === emailId ? { ...email, starred: !email.starred } : email
        )
      )
      
      // Update selected email if it's the one being updated
      if (selectedEmail && selectedEmail.id === emailId) {
        setSelectedEmail({ ...selectedEmail, starred: !selectedEmail.starred })
      }
    } catch (err: any) {
      console.error('Failed to toggle star:', err)
    }
  }

  // Clear selection
  const clearSelection = () => {
    setSelectedEmails(new Set())
  }

  // Handle delete functionality
  const handleDeleteSelected = async () => {
    try {
      // In a real implementation, this would call the backend API to delete emails
      console.log('Deleting emails:', Array.from(selectedEmails))
      
      // Remove deleted emails from the list
      setEmails(prevEmails => 
        prevEmails.filter(email => !selectedEmails.has(email.id))
      )
      
      // Clear selection
      setSelectedEmails(new Set())
      
      // If a selected email was deleted, close the detail view
      if (selectedEmail && selectedEmails.has(selectedEmail.id)) {
        setSelectedEmail(null)
      }
      
      alert('Emails deleted successfully!')
    } catch (err: any) {
      console.error('Failed to delete emails:', err)
      alert('Failed to delete emails. Please try again.')
    }
  }

  const handleArchiveSelected = () => {
    console.log('Archive emails:', Array.from(selectedEmails))
    // TODO: Implement archive functionality
    setSelectedEmails(new Set())
  }

  const handleUpdateCategory = async (emailId: string, category: string) => {
    try {
      await axios.patch(`/api/emails/${emailId}/category`, { category })
      // Update the email in the list
      setEmails(prevEmails => 
        prevEmails.map(email => 
          email.id === emailId ? { ...email, category } : email
        )
      )
      // Update selected email if it's the one being updated
      if (selectedEmail && selectedEmail.id === emailId) {
        setSelectedEmail({ ...selectedEmail, category })
      }
    } catch (err: any) {
      console.error('Failed to update category:', err)
    }
  }

  const fetchSuggestedReply = async (emailId: string) => {
    setLoadingReply(true)
    setSuggestedReply('')
    try {
      const response = await axios.post(`/api/emails/${emailId}/suggest-reply`)
      // Format the reply to be more concise and simple
      const formattedReply = response.data.suggestedReply
        .split('\n')
        .filter((line: string) => line.trim() !== '')
        .map((line: string) => line.trim())
        .join('\n\n')
      setSuggestedReply(formattedReply)
    } catch (err: any) {
      setSuggestedReply('Failed to generate suggested reply')
    } finally {
      setLoadingReply(false)
    }
  }

  const handleRegenerateReply = async () => {
    if (selectedEmail) {
      await fetchSuggestedReply(selectedEmail.id)
    }
  }

  const handleCopyReply = () => {
    if (suggestedReply) {
      navigator.clipboard.writeText(suggestedReply)
      // TODO: Show copied confirmation
      console.log('Reply copied to clipboard')
    }
  }

  const handleUseReply = () => {
    if (suggestedReply) {
      setReplyContent(suggestedReply)
      setShowSendButton(true)
    }
  }

  // Handle send reply functionality
  const handleSendReply = async () => {
    if (selectedEmail && replyContent) {
      try {
        // Send the actual email via backend API
        const response = await axios.post(`/api/emails/${selectedEmail.id}/send-reply`, {
          replyBody: replyContent
        });
        
        if (response.data.success) {
          // Create a sent email object for local display
          const sentEmail: Email = {
            id: `sent_${Date.now()}`,
            accountId: selectedEmail.accountId,
            subject: `Re: ${selectedEmail.subject}`,
            from: selectedEmail.to[0] || 'bimritha1122@gmail.com',
            to: [selectedEmail.from.match(/<(.+)>/)?.[1] || selectedEmail.from],
            date: new Date().toISOString(),
            body: replyContent,
            folder: 'sent',
            category: 'Uncategorized',
          } as Email
          
          // Add to emails list (in a real app, this would be stored in backend)
          setEmails(prevEmails => [sentEmail, ...prevEmails])
          
          // Show success message
          alert(`Reply sent successfully to ${selectedEmail.from}!`)
          
          // Reset after sending
          setReplyContent('')
          setShowSendButton(false)
          setSuggestedReply('')
          
          // Refresh email list to show the newly sent email
          fetchEmails()
        } else {
          throw new Error(response.data.error || 'Failed to send reply');
        }
      } catch (error: any) {
        console.error('Failed to send reply:', error)
        alert(`Failed to send reply: ${error.response?.data?.error || error.message || 'Please try again.'}`);
      }
    }
  }

  const openEmailDetail = (email: Email) => {
    setSelectedEmail(email)
    setSuggestedReply('')
  }

  const closeEmailDetail = () => {
    setSelectedEmail(null)
    setSuggestedReply('')
  }

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo">
            <div className="logo-icon">📧</div>
            <div>
              <div className="logo-title">OneBox</div>
              <div className="logo-subtitle">AI Email Manager</div>
            </div>
          </div>
        </div>

        {/* Compose Button - Updated with SVG icon */}
        <button className="compose-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"></path>
          </svg>
          Compose
        </button>

        {/* Folders Section - Updated with SVG icons and Starred folder */}
        <div className="sidebar-section">
          <div className="section-title">Folders</div>
          <div className="folder-list">
            <div 
              className={`folder-item ${activeFolder === 'all' ? 'active' : ''}`}
              onClick={() => { setActiveFolder('all'); setFolderFilter(''); }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
              </svg>
              <span className="folder-name">All Inboxes</span>
              <span className="folder-count">{allEmailsCount}</span>
            </div>
            {/* Starred Folder */}
            <div 
              className={`folder-item ${activeFolder === 'starred' ? 'active' : ''}`}
              onClick={() => { setActiveFolder('starred'); setFolderFilter('starred'); }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
              <span className="folder-name">Starred</span>
              <span className="folder-count">
                {emails.filter(e => e.starred).length}
              </span>
            </div>
            <div 
              className={`folder-item ${activeFolder === 'sent' ? 'active' : ''}`}
              onClick={() => { setActiveFolder('sent'); setFolderFilter('sent'); }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"></path>
              </svg>
              <span className="folder-name">Sent</span>
            </div>
            <div 
              className={`folder-item ${activeFolder === 'drafts' ? 'active' : ''}`}
              onClick={() => { setActiveFolder('drafts'); setFolderFilter('drafts'); }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
              <span className="folder-name">Drafts</span>
            </div>
            <div 
              className={`folder-item ${activeFolder === 'spam' ? 'active' : ''}`}
              onClick={() => { setActiveFolder('spam'); setFolderFilter('spam'); }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 15h.01M10 9h.01M14 15h.01M14 9h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"></path>
              </svg>
              <span className="folder-name">Spam</span>
            </div>
            <div 
              className={`folder-item ${activeFolder === 'trash' ? 'active' : ''}`}
              onClick={() => { setActiveFolder('trash'); setFolderFilter('trash'); }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
              <span className="folder-name">Trash</span>
            </div>
          </div>
        </div>

        {/* Filters Section - Updated with icons */}
        <div className="sidebar-section">
          <div className="section-title">Filters</div>
          <div className="filter-list">
            <div 
              className={`filter-item ${categoryFilter === '' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('')}
            >
              <span className="filter-dot" style={{backgroundColor: '#3b82f6'}}></span>
              <span className="filter-name">All</span>
              <span className="filter-count">{allEmailsCount}</span>
            </div>
            <div 
              className={`filter-item ${categoryFilter === 'Interested' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('Interested')}
            >
              <span className="filter-dot" style={{backgroundColor: '#10b981'}}></span>
              <span className="filter-name">Interested</span>
              <span className="filter-count">{getCategoryCount('Interested')}</span>
            </div>
            <div 
              className={`filter-item ${categoryFilter === 'Meeting Booked' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('Meeting Booked')}
            >
              <span className="filter-dot" style={{backgroundColor: '#3b82f6'}}></span>
              <span className="filter-name">Meeting Booked</span>
              <span className="filter-count">{getCategoryCount('Meeting Booked')}</span>
            </div>
            <div 
              className={`filter-item ${categoryFilter === 'Not Interested' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('Not Interested')}
            >
              <span className="filter-dot" style={{backgroundColor: '#ef4444'}}></span>
              <span className="filter-name">Not Interested</span>
              <span className="filter-count">{getCategoryCount('Not Interested')}</span>
            </div>
            <div 
              className={`filter-item ${categoryFilter === 'Spam' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('Spam')}
            >
              <span className="filter-dot" style={{backgroundColor: '#f59e0b'}}></span>
              <span className="filter-name">Spam</span>
              <span className="filter-count">{getCategoryCount('Spam')}</span>
            </div>
            <div 
              className={`filter-item ${categoryFilter === 'Out of Office' ? 'active' : ''}`}
              onClick={() => setCategoryFilter('Out of Office')}
            >
              <span className="filter-dot" style={{backgroundColor: '#8b5cf6'}}></span>
              <span className="filter-name">Out of Office</span>
              <span className="filter-count">{getCategoryCount('Out of Office')}</span>
            </div>
          </div>
        </div>

        {/* Settings */}
        <div className="sidebar-footer">
          <div className="settings-item">
            <span className="settings-icon">⚙️</span>
            <span>Settings</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Top Bar */}
        <div className="topbar">
          <div className="topbar-left">
            <h1 className="inbox-title">
              {activeFolder === 'starred' ? 'Starred' : activeFolder === 'sent' ? 'Sent' : 'All Inbox(s)'}
            </h1>
            <span className="inbox-count">
              {activeFolder === 'starred' 
                ? `${emails.filter(e => e.starred).length} emails` 
                : activeFolder === 'sent' 
                ? `${emails.filter(e => e.folder === 'sent' || e.id.startsWith('sent_')).length} emails`
                : `${allEmailsCount} emails`}
            </span>
          </div>
          <div className="topbar-right">
            <input
              type="text"
              className="search-input"
              placeholder="Search emails..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button className="icon-btn" onClick={handleSearch}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="M21 21l-4.35-4.35"></path>
              </svg>
            </button>
            <button className="icon-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </button>
          </div>
        </div>

        {/* Filter Bar - Updated with new styles */}
        <div className="filter-bar">
          <div className="filter-info">
            <span className="filter-label">Applied Filters:</span>
            {accountFilter && (
              <span className="filter-tag">
                {accountFilter === 'account_1' ? 'bimritha1122@gmail.com' : 'anayagerukatte@gmail.com'}
                <button 
                  className="filter-tag-clear" 
                  onClick={() => setAccountFilter('')}
                >
                  ×
                </button>
              </span>
            )}
            {categoryFilter && (
              <span className="filter-tag">
                {categoryFilter}
                <button 
                  className="filter-tag-clear" 
                  onClick={() => setCategoryFilter('')}
                >
                  ×
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="filter-tag">
                "{searchQuery}"
                <button 
                  className="filter-tag-clear" 
                  onClick={() => setSearchQuery('')}
                >
                  ×
                </button>
              </span>
            )}
          </div>
          <div className="filter-actions">
            <select className="filter-select" value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
              <option value="account_1">bimritha1122@gmail.com</option>
              <option value="account_2">anayagerukatte@gmail.com</option>
            </select>
            <select className="filter-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as CategoryType)}>
              <option value="">All Categories</option>
              <option value="Interested">Interested</option>
              <option value="Meeting Booked">Meeting Booked</option>
              <option value="Not Interested">Not Interested</option>
              <option value="Spam">Spam</option>
              <option value="Out of Office">Out of Office</option>
            </select>
            <button className="search-btn" onClick={handleSearch}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="M21 21l-4.35-4.35"></path>
              </svg>
              Search
            </button>
          </div>
        </div>

        {/* Action Toolbar (shown when emails are selected) */}
        {selectedEmails.size > 0 && (
          <div className="action-toolbar">
            <div className="action-toolbar-left">
              <input 
                type="checkbox" 
                checked={selectedEmails.size === emails.length}
                onChange={handleSelectAll}
                className="action-checkbox"
              />
              <span className="selected-count">{selectedEmails.size} selected</span>
              <button className="clear-selection-btn" onClick={clearSelection}>
                Clear
              </button>
            </div>
            <div className="action-toolbar-right">
              <button className="toolbar-btn" onClick={handleDeleteSelected}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
                Delete
              </button>
              <button className="toolbar-btn" onClick={handleArchiveSelected}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                </svg>
                Archive
              </button>
              {/* Replace "More" with "Mark As" */}
              <div className="toolbar-more">
                <button className="toolbar-btn" onClick={() => setShowMoreOptions(!showMoreOptions)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 5v14M5 12h14"></path>
                  </svg>
                  Mark As
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 9l6 6 6-6"></path>
                  </svg>
                </button>
                {showMoreOptions && (
                  <div className="more-dropdown">
                    <div className="category-dropdown-simple">
                      <div className="category-dropdown-header">Change Category</div>
                      <button 
                        className="category-dropdown-item" 
                        onClick={() => {
                          // Apply to all selected emails
                          selectedEmails.forEach(emailId => {
                            handleUpdateCategory(emailId, 'Interested')
                          })
                          setShowMoreOptions(false)
                          setSelectedEmails(new Set())
                        }}
                      >
                        <span className="filter-dot" style={{backgroundColor: '#10b981'}}></span>
                        Interested
                      </button>
                      <button 
                        className="category-dropdown-item" 
                        onClick={() => {
                          selectedEmails.forEach(emailId => {
                            handleUpdateCategory(emailId, 'Meeting Booked')
                          })
                          setShowMoreOptions(false)
                          setSelectedEmails(new Set())
                        }}
                      >
                        <span className="filter-dot" style={{backgroundColor: '#3b82f6'}}></span>
                        Meeting Booked
                      </button>
                      <button 
                        className="category-dropdown-item" 
                        onClick={() => {
                          selectedEmails.forEach(emailId => {
                            handleUpdateCategory(emailId, 'Not Interested')
                          })
                          setShowMoreOptions(false)
                          setSelectedEmails(new Set())
                        }}
                      >
                        <span className="filter-dot" style={{backgroundColor: '#ef4444'}}></span>
                        Not Interested
                      </button>
                      <button 
                        className="category-dropdown-item" 
                        onClick={() => {
                          selectedEmails.forEach(emailId => {
                            handleUpdateCategory(emailId, 'Spam')
                          })
                          setShowMoreOptions(false)
                          setSelectedEmails(new Set())
                        }}
                      >
                        <span className="filter-dot" style={{backgroundColor: '#f59e0b'}}></span>
                        Spam
                      </button>
                      <button 
                        className="category-dropdown-item" 
                        onClick={() => {
                          selectedEmails.forEach(emailId => {
                            handleUpdateCategory(emailId, 'Out of Office')
                          })
                          setShowMoreOptions(false)
                          setSelectedEmails(new Set())
                        }}
                      >
                        <span className="filter-dot" style={{backgroundColor: '#8b5cf6'}}></span>
                        Out of Office
                      </button>
                      <button 
                        className="category-dropdown-item" 
                        onClick={() => {
                          selectedEmails.forEach(emailId => {
                            handleUpdateCategory(emailId, 'Uncategorized')
                          })
                          setShowMoreOptions(false)
                          setSelectedEmails(new Set())
                        }}
                      >
                        <span className="filter-dot" style={{backgroundColor: '#94a3b8'}}></span>
                        Uncategorized
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Email List */}
        <div className="email-list-container">
          {loading && <div className="loading-state">Loading emails...</div>}
          {error && <div className="error-state">{error}</div>}
          {!loading && !error && emails.length === 0 && (
            <div className="empty-state">No emails found</div>
          )}
          {!loading && !error && emails.length > 0 && (
            <div className="email-list-modern">
              {(activeFolder === 'starred' 
                ? emails.filter(email => email.starred) 
                : emails
              ).map((email) => (
                <div 
                  key={email.id} 
                  className={`email-row ${selectedEmail?.id === email.id ? 'selected' : ''} ${selectedEmails.has(email.id) ? 'checked' : ''}`}
                  onClick={() => openEmailDetail(email)}
                >
                  <div className="email-row-left">
                    <input 
                      type="checkbox" 
                      className="email-checkbox" 
                      checked={selectedEmails.has(email.id)}
                      onChange={(e) => {
                        e.stopPropagation()
                        toggleEmailSelection(email.id)
                      }}
                      onClick={(e) => e.stopPropagation()} 
                    />
                    {/* Star icon that toggles when clicked */}
                    <span 
                      className="email-star" 
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleStarEmail(email.id)
                      }}
                    >
                      {email.starred ? '★' : '☆'}
                    </span>
                  </div>
                  <div className="email-row-content">
                    <div className="email-row-header">
                      <span className="email-sender">{email.from.split('<')[0].trim() || email.from}</span>
                      <span className="email-date">{formatDate(email.date)}</span>
                    </div>
                    <div className="email-row-subject">
                      {email.subject}
                    </div>
                    <div className="email-row-preview">
                      {email.body.substring(0, 100)}...
                    </div>
                  </div>
                  <div className="email-row-right">
                    <span className={`category-tag ${getCategoryClass(email.category)}`}>
                      {email.category}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Email Detail Modal */}
      {selectedEmail && (
        <div className="modal-overlay" onClick={closeEmailDetail}>
          <div className="modal-modern" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-modern">
              <div className="modal-title-modern">{selectedEmail.subject}</div>
              <button className="close-btn-modern" onClick={closeEmailDetail}>×</button>
            </div>
            <div className="modal-body-modern">
              <div className="email-detail-header">
                <div className="sender-info">
                  <div className="sender-avatar">{selectedEmail.from.charAt(0).toUpperCase()}</div>
                  <div>
                    <div className="sender-name">{selectedEmail.from.split('<')[0].trim()}</div>
                    <div className="sender-email">{selectedEmail.from.match(/<(.+)>/)?.[1] || selectedEmail.from}</div>
                  </div>
                </div>
                <span className={`category-tag-large ${getCategoryClass(selectedEmail.category)}`}>
                  {selectedEmail.category}
                </span>
              </div>

              <div className="email-detail-meta">
                <div><strong>To:</strong> {selectedEmail.to.join(', ')}</div>
                <div><strong>Received:</strong> {new Date(selectedEmail.date).toLocaleString()}</div>
              </div>

              <div className="email-body-modern">{selectedEmail.body}</div>

              <div className="ai-reply-section">
                <button 
                  className="generate-reply-btn" 
                  onClick={() => fetchSuggestedReply(selectedEmail.id)} 
                  disabled={loadingReply}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                    <path d="M2 2l7.586 7.586"></path>
                    <circle cx="11" cy="11" r="2"></circle>
                  </svg>
                  {loadingReply ? 'Generating Reply...' : 'AI Suggested Reply'}
                  <span className="rag-badge">RAG Powered</span>
                </button>
              </div>

              {suggestedReply && (
                <div className="suggested-reply-modern">
                  <h4>💡 AI Suggested Reply</h4>
                  <div className="reply-text-modern">{suggestedReply}</div>
                  <div className="reply-actions">
                    <button className="use-reply-btn" onClick={handleUseReply}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                      Use This Reply
                    </button>
                    <button className="regenerate-btn" onClick={handleRegenerateReply}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="1 4 1 10 7 10"></polyline>
                        <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
                      </svg>
                      Regenerate
                    </button>
                    <button className="copy-btn" onClick={handleCopyReply}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                      Copy
                    </button>
                  </div>
                </div>
              )}

              {showSendButton && (
                <div className="send-reply-section">
                  <textarea 
                    className="reply-textarea"
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Write your reply here..."
                  />
                  <div className="send-actions">
                    <button 
                      className="send-btn" 
                      onClick={handleSendReply}
                      disabled={!replyContent.trim()}
                    >
                      Send Reply
                    </button>
                  </div>
                </div>
              )}

              <div className="email-actions">
                <button className="action-btn primary">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"></path>
                  </svg>
                  Reply
                </button>
                <button className="action-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"></path>
                  </svg>
                  Forward
                </button>
                <button 
                  className="action-btn delete"
                  onClick={() => {
                    // Delete this email
                    handleDeleteSelected()
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
