import java.util.*;

class Solution {
    StringBuilder screen = new StringBuilder();
    void greet(String text) {
        for (int i = 0; i < text.length(); i++) screen.append(text.charAt(i));
        screen.append('\n');
    }
    public String solve(String text) {
        greet(text);
        return screen.toString();
    }
}
