class Solution {
    public int solve(int n) {
        int rest = n, place = 1, answer = 0;
        while (rest > 0) {
            answer += (rest % 9) * place;
            rest /= 9;
            place *= 10;
        }
        return answer;
    }
}
