using Microsoft.AspNetCore.SignalR;
using SignalR.Data;
using SignalR.Models;

namespace ProjectGym.BusinessLogic.Servies.SignalR
{
    public class ChatHub : Hub
    {
        private readonly ChatDbContext _dbContext;

        public ChatHub(ChatDbContext dbContext)
        {
            _dbContext = dbContext;
        }

        //public async Task SendMessage(string name, string message)
        //{
        //    await Clients.All.SendAsync("NewMessage", name, message);

        //    var chatMessage = new ChatMessage
        //    {
        //        Sender = name,
        //        Message = message
        //    };

        //    _dbContext.ChatMessages.Add(chatMessage);
        //    await _dbContext.SaveChangesAsync();


        //}


        public async Task SendMessage(ChatMessage chatMessage)
        {
            _dbContext.ChatMessages.Add(chatMessage);
            await _dbContext.SaveChangesAsync();
            await Clients.All.SendAsync("NewMessage", chatMessage);
        }
    }
}
