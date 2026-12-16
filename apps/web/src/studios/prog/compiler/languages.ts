/** The languages of the compiler page. Each one really runs, in this browser. */
export type CompilerLanguage = 'python' | 'java' | 'cpp' | 'javascript';

export interface LanguageEntry {
  readonly id: CompilerLanguage;
  readonly name: string;
  readonly file: string;
  readonly starter: string;
  /** How a program in this language reads what is typed in the Input box. */
  readonly reads: string;
  /** Said while its tools are fetched, the first time only. */
  readonly first: string;
}

export const COMPILER_LANGUAGES: ReadonlyArray<LanguageEntry> = [
  {
    id: 'python',
    name: 'Python',
    file: 'main.py',
    starter: `# Write Python here, then press Run.

print("Try clicking the Run button.")
`,
    reads: 'input()',
    first: 'about 13 MB',
  },
  {
    id: 'java',
    name: 'Java',
    file: 'Main.java',
    starter: `// Write Java here, then press Run.

class Main {
    public static void main(String[] args) {
        System.out.println("Try clicking the Run button.");
    }
}
`,
    reads: 'Scanner(System.in)',
    first: 'about 8 MB',
  },
  {
    id: 'cpp',
    name: 'C++',
    file: 'main.cpp',
    starter: `// Write C++ here, then press Run.
#include <iostream>
using namespace std;

int main() {
    cout << "Try clicking the Run button." << endl;
    return 0;
}
`,
    reads: 'cin',
    first: 'about 27 MB',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    file: 'main.js',
    starter: `// Write JavaScript here, then press Run.

console.log("Try clicking the Run button.");
`,
    reads: 'prompt()',
    first: '',
  },
];
