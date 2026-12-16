class Solution {
    public boolean solve(int n) {
        int digits = 0;
        int rest = n;
        while (rest > 0) {
            digits += 1;
            rest = rest / 10;
        }
        int sum = 0;
        for (int k = 0; k < digits; k++) {
            int place = 1;
            for (int j = 0; j < k; j++) place *= 10;
            sum += (n / place) % 10;
        }
        return n % sum == 0;
    }
}
