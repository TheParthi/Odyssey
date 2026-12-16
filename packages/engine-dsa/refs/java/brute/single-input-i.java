class Solution {
    public String solve(String line) {
        int i = 0;
        while (i < line.length() && line.charAt(i) == ' ') i++;
        int sign = 1;
        if (i < line.length() && (line.charAt(i) == '-' || line.charAt(i) == '+')) {
            sign = line.charAt(i) == '-' ? -1 : 1;
            i++;
        }
        long value = 0;
        while (i < line.length() && line.charAt(i) >= '0' && line.charAt(i) <= '9') {
            value = value * 10 + (line.charAt(i) - 48);
            i++;
        }
        value = sign * value;
        String printed = String.valueOf(value);
        return printed;
    }
}
