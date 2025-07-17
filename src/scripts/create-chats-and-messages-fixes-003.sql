-- First, drop existing tables if they exist (to start fresh)
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS chats CASCADE;

-- Drop existing functions and triggers
DROP FUNCTION IF EXISTS update_chat_metadata() CASCADE;

-- Create chats table
CREATE TABLE chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  starred BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  turn_count INTEGER DEFAULT 0,
  total_messages INTEGER DEFAULT 0
);

-- Create messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID REFERENCES chats(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  turn_number INTEGER NOT NULL,
  message_order INTEGER NOT NULL, -- Order within the turn (user=1, assistant=2)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- User message specific fields
  user_query_length INTEGER,
  
  -- Assistant message specific fields
  model_provider TEXT,
  model_name TEXT,
  web_search_used BOOLEAN DEFAULT FALSE,
  processing_time_ms INTEGER,
  generation_time_ms INTEGER,
  token_count INTEGER,
  citations JSONB -- Array of citation objects with url, title, etc.
);

-- Create indexes for efficient queries
CREATE INDEX idx_chats_user_id ON chats(user_id);
CREATE INDEX idx_chats_updated_at ON chats(updated_at DESC);
CREATE INDEX idx_chats_starred ON chats(starred) WHERE starred = TRUE;

CREATE INDEX idx_messages_chat_id ON messages(chat_id);
CREATE INDEX idx_messages_turn_order ON messages(chat_id, turn_number, message_order);
CREATE INDEX idx_messages_created_at ON messages(created_at);

-- Create function to update chat metadata
CREATE OR REPLACE FUNCTION update_chat_metadata()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Update chat metadata when new message is added
    UPDATE chats 
    SET 
      updated_at = NEW.created_at,
      last_message_at = NEW.created_at,
      total_messages = total_messages + 1,
      turn_count = CASE 
        WHEN NEW.role = 'assistant' THEN NEW.turn_number
        ELSE turn_count
      END
    WHERE id = NEW.chat_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update chat metadata
CREATE TRIGGER update_chat_metadata_trigger
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION update_chat_metadata();

-- Enable Row Level Security (RLS)
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create policies for chats table
CREATE POLICY "Users can view own chats" ON chats
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own chats" ON chats
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own chats" ON chats
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own chats" ON chats
  FOR DELETE USING (auth.uid() = user_id);

-- Create policies for messages table
CREATE POLICY "Users can view messages from own chats" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM chats 
      WHERE chats.id = messages.chat_id 
      AND chats.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create messages in own chats" ON messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM chats 
      WHERE chats.id = messages.chat_id 
      AND chats.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update messages in own chats" ON messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM chats 
      WHERE chats.id = messages.chat_id 
      AND chats.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete messages from own chats" ON messages
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM chats 
      WHERE chats.id = messages.chat_id 
      AND chats.user_id = auth.uid()
    )
  );

-- Grant necessary permissions
GRANT ALL ON chats TO authenticated;
GRANT ALL ON messages TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
