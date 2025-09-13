'use client'

import { useState } from 'react'
import { useUser } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { 
  User, 
  Mail, 
  Calendar, 
  MapPin, 
  Briefcase, 
  Edit3, 
  Save, 
  X,
  Phone,
  Globe,
  Building,
  Verified
} from 'lucide-react'
import { toast } from 'sonner'

interface ProfileData {
  firstName: string
  lastName: string
  bio: string
  company: string
  location: string
  website: string
  phone: string
}

export function ProfileSection() {
  const { user, isLoaded } = useUser()
  const [isEditing, setIsEditing] = useState(false)
  const [profileData, setProfileData] = useState<ProfileData>({
    firstName: '',
    lastName: '',
    bio: '',
    company: '',
    location: '',
    website: '',
    phone: ''
  })
  const [saving, setSaving] = useState(false)

  // Initialize profile data from user
  useState(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        bio: user.publicMetadata?.bio as string || '',
        company: user.publicMetadata?.company as string || '',
        location: user.publicMetadata?.location as string || '',
        website: user.publicMetadata?.website as string || '',
        phone: user.phoneNumbers?.[0]?.phoneNumber || ''
      })
    }
  })

  const handleSave = async () => {
    if (!user) return
    
    setSaving(true)
    try {
      // Update user profile
      await user.update({
        firstName: profileData.firstName,
        lastName: profileData.lastName
      })

      // Update metadata
      await user.update({
        publicMetadata: {
          bio: profileData.bio,
          company: profileData.company,
          location: profileData.location,
          website: profileData.website
        }
      })

      setIsEditing(false)
      toast.success('Profile updated successfully!')
    } catch (error) {
      console.error('Error updating profile:', error)
      toast.error('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        bio: user.publicMetadata?.bio as string || '',
        company: user.publicMetadata?.company as string || '',
        location: user.publicMetadata?.location as string || '',
        website: user.publicMetadata?.website as string || '',
        phone: user.phoneNumbers?.[0]?.phoneNumber || ''
      })
    }
    setIsEditing(false)
  }

  if (!isLoaded || !user) {
    return null
  }

  const memberSince = new Date(user.createdAt!).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long'
  })

  return (
    <Card className="h-fit">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Profile</CardTitle>
          {!isEditing ? (
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              <Edit3 className="h-4 w-4 mr-2" />
              Edit
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={handleCancel}
                disabled={saving}
              >
                <X className="h-4 w-4" />
              </Button>
              <Button 
                size="sm"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Avatar and Basic Info */}
        <div className="flex flex-col items-center text-center space-y-3">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user.imageUrl} alt="Profile picture" />
            <AvatarFallback className="text-lg">
              {user.firstName?.[0]}{user.lastName?.[0]}
            </AvatarFallback>
          </Avatar>
          
          {!isEditing ? (
            <div className="space-y-1">
              <h3 className="font-semibold text-lg">
                {user.firstName} {user.lastName}
              </h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="h-3 w-3" />
                {user.primaryEmailAddress?.emailAddress}
                {user.primaryEmailAddress?.verification?.status === 'verified' && (
                  <Verified className="h-3 w-3 text-secondary" />
                )}
              </div>
            </div>
          ) : (
            <div className="w-full space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="firstName" className="text-xs">First Name</Label>
                  <Input
                    id="firstName"
                    value={profileData.firstName}
                    onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                    className="h-8"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-xs">Last Name</Label>
                  <Input
                    id="lastName"
                    value={profileData.lastName}
                    onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                    className="h-8"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* Profile Details */}
        <div className="space-y-4">
          {!isEditing ? (
            <>
              {profileData.bio && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Bio</p>
                  <p className="text-sm">{profileData.bio}</p>
                </div>
              )}
              
              <div className="grid gap-3">
                {profileData.company && (
                  <div className="flex items-center gap-2 text-sm">
                    <Building className="h-4 w-4 text-muted-foreground" />
                    <span>{profileData.company}</span>
                  </div>
                )}
                
                {profileData.location && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{profileData.location}</span>
                  </div>
                )}
                
                {profileData.website && (
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <a 
                      href={profileData.website.startsWith('http') ? profileData.website : `https://${profileData.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      {profileData.website}
                    </a>
                  </div>
                )}
                
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>Member since {memberSince}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="bio" className="text-sm">Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell us about yourself..."
                  value={profileData.bio}
                  onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))}
                  className="resize-none"
                  rows={3}
                />
              </div>
              
              <div>
                <Label htmlFor="company" className="text-sm">Company</Label>
                <Input
                  id="company"
                  placeholder="Your company"
                  value={profileData.company}
                  onChange={(e) => setProfileData(prev => ({ ...prev, company: e.target.value }))}
                />
              </div>
              
              <div>
                <Label htmlFor="location" className="text-sm">Location</Label>
                <Input
                  id="location"
                  placeholder="City, Country"
                  value={profileData.location}
                  onChange={(e) => setProfileData(prev => ({ ...prev, location: e.target.value }))}
                />
              </div>
              
              <div>
                <Label htmlFor="website" className="text-sm">Website</Label>
                <Input
                  id="website"
                  placeholder="https://yourwebsite.com"
                  value={profileData.website}
                  onChange={(e) => setProfileData(prev => ({ ...prev, website: e.target.value }))}
                />
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* Account Stats */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Account Status</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="text-xs">
              <User className="h-3 w-3 mr-1" />
              Premium User
            </Badge>
            <Badge variant="outline" className="text-xs">
              <Verified className="h-3 w-3 mr-1" />
              Verified
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
