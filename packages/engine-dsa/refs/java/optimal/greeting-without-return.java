import java.util.*;

class Solution {
    private StringBuilder screen = new StringBuilder();

    private void greet(String text) {
        screen.append(text).append('\n');
    }

    public String solve(String text) {
        screen = new StringBuilder();
        greet(text);
        return screen.toString();
    }
}
