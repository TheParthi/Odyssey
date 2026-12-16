class Solution {
    public int solve(String ch) {
        String digits = "0123456789";
        int k = 0;
        while (digits.charAt(k) != ch.charAt(0)) k++;
        return k;
    }
}
