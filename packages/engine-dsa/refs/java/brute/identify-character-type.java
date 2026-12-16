import java.util.*;

class Solution {
    public String solve(String ch) {
        String[][] groups = {{"Uppercase", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"}, {"Lowercase", "abcdefghijklmnopqrstuvwxyz"}, {"Digit", "0123456789"}};
        for (String[] g : groups) {
            if (g[1].indexOf(ch.charAt(0)) >= 0) return g[0];
        }
        return "Special Character";
    }
}
