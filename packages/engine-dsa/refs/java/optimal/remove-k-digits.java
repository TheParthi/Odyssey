import java.util.*;

class Solution {
    public String solve(String num, int k) {
        StringBuilder stack = new StringBuilder();
        for (char d : num.toCharArray()) {
            while (k > 0 && stack.length() > 0 && stack.charAt(stack.length() - 1) > d) {
                stack.setLength(stack.length() - 1);
                k--;
            }
            stack.append(d);
        }
        while (k > 0 && stack.length() > 0) {
            stack.setLength(stack.length() - 1);
            k--;
        }
        int i = 0;
        while (i < stack.length() && stack.charAt(i) == '0') i++;
        String trimmed = stack.substring(i);
        return trimmed.isEmpty() ? "0" : trimmed;
    }
}
