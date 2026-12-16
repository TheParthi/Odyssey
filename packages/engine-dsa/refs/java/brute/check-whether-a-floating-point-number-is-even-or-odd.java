class Solution {
    public String solve(String num) {
        long value = 0;
        int i = num.charAt(0) == '-' ? 1 : 0;
        while (i < num.length() && num.charAt(i) != '.') {
            value = value * 10 + (num.charAt(i) - '0');
            i++;
        }
        if (value % 2 == 0) return "even";
        return "odd";
    }
}
