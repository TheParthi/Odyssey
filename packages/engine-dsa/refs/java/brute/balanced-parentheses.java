import java.util.*;

class Solution {
    public boolean solve(String s) {
        String rest = s;
        while (true) {
            int k = 0;
            while (k + 1 < rest.length() && !isPair(rest.charAt(k), rest.charAt(k + 1))) k++;
            if (k + 1 >= rest.length()) return rest.isEmpty();
            rest = rest.substring(0, k) + rest.substring(k + 2);
        }
    }

    private boolean isPair(char a, char b) {
        return (a == '(' && b == ')') || (a == '[' && b == ']') || (a == '{' && b == '}');
    }
}
