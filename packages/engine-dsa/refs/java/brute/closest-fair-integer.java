class Solution {
    public int solve(int n) {
        long k = n;
        while (true) {
            String digits = String.valueOf(k);
            if (digits.length() % 2 == 1) { k = (long) Math.pow(10, digits.length()); continue; }
            int even = 0;
            for (char ch : digits.toCharArray()) if ((ch - '0') % 2 == 0) even++;
            if (even * 2 == digits.length()) return (int) k;
            k++;
        }
    }
}
