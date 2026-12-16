import java.util.*;

class Solution {
    public String solve(String s) {
        String result = "";
        StringBuilder word = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch != ' ') {
                word.append(ch);
            } else if (word.length() > 0) {
                result = result.isEmpty() ? word.toString() : word + " " + result;
                word.setLength(0);
            }
        }
        if (word.length() > 0) result = result.isEmpty() ? word.toString() : word + " " + result;
        return result;
    }
}
