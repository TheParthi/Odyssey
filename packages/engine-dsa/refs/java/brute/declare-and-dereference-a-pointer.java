class Solution {
    public int solve(int a) {
        String[] names = { "x", "y", "a" };
        int[] memory = { 0, 0, a };
        int p = -1;
        for (int addr = 0; addr < names.length; addr++) if (names[addr].equals("a")) p = addr;
        return memory[p];
    }
}
