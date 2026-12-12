using System;
using System.Collections.Generic;

namespace SignalR.Models;

public partial class ChatMessage
{
    public int Id { get; set; }

    public string Sender { get; set; } = null!;

    public string Message { get; set; } = null!;

    public DateTime CreatedAt { get; set; }
}
