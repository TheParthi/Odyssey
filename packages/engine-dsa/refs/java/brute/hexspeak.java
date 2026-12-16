import java.util.*;

class Solution {
    public String solve(String num) {
        String hex = Long.toHexString(Long.parseLong(num)).toUpperCase();
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < hex.length(); i++) {
            char c = hex.charAt(i);
            if (c == '0') out.append('O');
            else if (c == '1') out.append('I');
            else if (c >= 'A' && c <= 'F') out.append(c);
            else return "ERROR";
        }
        return out.toString();
    }
}
