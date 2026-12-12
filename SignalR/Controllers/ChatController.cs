using Microsoft.AspNetCore.Mvc;

namespace ProjectGym.Presentation.Controllers
{
    public class ChatController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
    }
}
