class Solution {
    public String solve(String num) {
        int dot = num.indexOf('.');
        int end = dot == -1 ? num.length() : dot;
        char last = num.charAt(end - 1);
        return "02468".indexOf(last) >= 0 ? "even" : "odd";
    }
}
