class Solution {
    public boolean solve(String s) {
        StringBuilder quotient = new StringBuilder();
        int rem = 0;
        for (int i = 0; i < s.length(); i++) {
            int cur = rem * 10 + (s.charAt(i) - '0');
            quotient.append(cur / 9);
            rem = cur % 9;
        }
        return rem == 0;
    }
}
