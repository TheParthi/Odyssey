class Solution {
    public String solve(String text) {
        String screen = "";
        for (int i = 0; i < text.length(); i++) screen = screen + text.charAt(i);
        screen = screen + "\n";
        return screen;
    }
}
