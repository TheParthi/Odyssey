string solve(int a, int b) {
    string answer = "";
    if (a > b) answer = "First";
    if (a < b) answer = "Second";
    if (a == b) answer = "Equal";
    return answer;
}
