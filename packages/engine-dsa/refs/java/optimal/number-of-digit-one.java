class Solution {
    public int solve(int n) {
        long total = 0, place = 1;
        while (place <= n) {
            long high = n / (place * 10), cur = (n / place) % 10, low = n % place;
            if (cur == 0) total += high * place;
            else if (cur == 1) total += high * place + low + 1;
            else total += (high + 1) * place;
            place *= 10;
        }
        return (int) total;
    }
}
