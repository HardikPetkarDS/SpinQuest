function showWinner(prize){

    document.getElementById("winnerText").innerHTML=prize;

    document.getElementById("winnerPopup").style.display="flex";

}

function closePopup(){

    document.getElementById("winnerPopup").style.display="none";

}