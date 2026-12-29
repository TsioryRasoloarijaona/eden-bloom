import { useLoaderData } from 'react-router'
import { PageConnectee, PageInterdite } from '../cadre.tsx'
import type { chargerMoi } from '../chargements.ts'
import { Bloc } from '../composants.tsx'
import { useTextes } from '../langue.ts'
import type { Menu } from '../menus.ts'

/** Un module du menu qui n'est pas encore développé (R4). */
export default function EnPreparation({ menu }: { menu: Menu }) {
  const { moi } = useLoaderData<typeof chargerMoi>()
  const { menus, preparation } = useTextes()
  if (!moi.menus.includes(menu)) return <PageInterdite moi={moi} />
  return (
    <PageConnectee moi={moi} titre={menus[menu]}>
      <Bloc>
        <div className="p-4 md:p-6">
          <h2 className="text-base font-semibold">{preparation.titre}</h2>
          <p className="mt-0.5 text-second">{preparation.message}</p>
        </div>
      </Bloc>
    </PageConnectee>
  )
}
